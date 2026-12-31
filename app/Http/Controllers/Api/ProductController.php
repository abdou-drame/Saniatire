<?php

namespace App\Http\Controllers\Api;

use App\Domain\Pharmacie\Models\Product;
use App\Http\Controllers\Controller;
use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:stock.view', only: ['index', 'show']),
            new Middleware('permission:stock.create', only: ['store', 'import']),
            new Middleware('permission:stock.update', only: ['update', 'import']),
            new Middleware('permission:stock.delete', only: ['destroy']),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->withSum('batches as stock_total', 'quantite_stock')
            ->when($request->string('categorie')->isNotEmpty(), fn ($q) => $q->where('categorie', $request->string('categorie')))
            ->when($request->has('actif'), fn ($q) => $q->where('actif', $request->boolean('actif')))
            ->orderBy('nom_commercial')
            ->orderBy('id')->paginate($this->perPage());

        return ProductResource::collection($products)->response();
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $product = Product::create($request->validated())->refresh();

        return (new ProductResource($product))->response()->setStatusCode(201);
    }

    /** Import en une fois (tout ou rien), rejouable : un produit de même nom est mis à jour. */
    public function import(Request $request): JsonResponse
    {
        $lignes = $request->validate([
            'lignes' => ['required', 'array', 'min:1', 'max:1000'],
            'lignes.*.nom_commercial' => ['required', 'string', 'max:255', 'distinct:ignore_case'],
            'lignes.*.dci' => ['required', 'string', 'max:255'],
            'lignes.*.forme_galenique' => ['required', 'string', 'max:255'],
            'lignes.*.dosage' => ['nullable', 'string', 'max:255'],
            'lignes.*.categorie' => ['required', 'in:medicament,consommable,dispositif_medical'],
            'lignes.*.unite_vente' => ['required', 'string', 'max:255'],
            'lignes.*.prix_vente_unitaire' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ])['lignes'];

        $bilan = DB::transaction(function () use ($lignes) {
            $crees = 0;
            $modifies = 0;

            foreach ($lignes as $ligne) {
                $product = Product::firstOrNew(['nom_commercial' => $ligne['nom_commercial']]);
                $existait = $product->exists;
                $product->fill($ligne)->save();

                $crees += $existait ? 0 : 1;
                $modifies += $existait && $product->wasChanged() ? 1 : 0;
            }

            return ['crees' => $crees, 'modifies' => $modifies, 'inchanges' => count($lignes) - $crees - $modifies];
        });

        return response()->json(['data' => $bilan]);
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->loadSum('batches as stock_total', 'quantite_stock'));
    }

    public function update(ProductRequest $request, Product $product): ProductResource
    {
        $product->update($request->validated());

        return new ProductResource($product);
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json(null, 204);
    }
}
