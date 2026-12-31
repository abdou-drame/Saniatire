<?php

namespace App\Http\Controllers\Api;

use App\Domain\Facturation\Models\ServiceTariff;
use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceTariffRequest;
use App\Http\Resources\ServiceTariffResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ServiceTariffController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:facturation.view', only: ['index', 'show']),
            new Middleware('permission:facturation.create', only: ['store', 'import']),
            new Middleware('permission:facturation.update', only: ['update', 'import']),
            new Middleware('permission:facturation.view|facturation.create|consultations.view|laboratoire.view|patients.update|maternite.create', only: ['catalog']),
            new Middleware('permission:facturation.delete', only: ['destroy']),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        return ServiceTariffResource::collection(ServiceTariff::query()->orderBy('categorie')->orderBy('libelle')->orderBy('id')->paginate($this->perPage()))->response();
    }

    public function store(ServiceTariffRequest $request): JsonResponse
    {
        $tariff = ServiceTariff::create([
            ...$request->validated(),
            'code' => $request->validated('code')
                ?? ServiceTariff::generateCode($request->validated('categorie'), $request->validated('libelle')),
        ])->refresh();

        return (new ServiceTariffResource($tariff))->response()->setStatusCode(201);
    }

    /**
     * Prestations actives que le personnel soignant peut choisir. Séparé de
     * index(), réservé à la facturation : un médecin doit pouvoir choisir
     * une analyse sans accéder à la gestion des tarifs.
     */
    public function catalog(Request $request): JsonResponse
    {
        $data = $request->validate([
            'categorie' => ['required', Rule::in([
                ServiceTariff::CATEGORIE_CONSULTATION, ServiceTariff::CATEGORIE_LABORATOIRE, ServiceTariff::CATEGORIE_ACTE,
            ])],
        ]);

        return ServiceTariffResource::collection(
            ServiceTariff::query()
                ->where('categorie', $data['categorie'])
                ->where('actif', true)
                ->where('code', '!=', ServiceTariff::CODE_LABORATOIRE_GENERIQUE)
                ->orderBy('libelle')
                ->get()
        )->response();
    }

    /**
     * Import en une fois (tout ou rien). Rejouable : une prestation déjà
     * présente (même code, ou même catégorie et même libellé) est mise à
     * jour, jamais dupliquée.
     */
    public function import(Request $request): JsonResponse
    {
        $lignes = $request->validate([
            'lignes' => ['required', 'array', 'min:1', 'max:1000'],
            'lignes.*.code' => ['nullable', 'string', 'max:255'],
            'lignes.*.categorie' => ['required', 'string', 'max:255'],
            'lignes.*.libelle' => ['required', 'string', 'max:255'],
            'lignes.*.prix_unitaire' => ['required', 'numeric', 'min:0', 'max:99999999'],
        ])['lignes'];

        $bilan = DB::transaction(function () use ($lignes) {
            $crees = 0;
            $modifies = 0;

            foreach ($lignes as $ligne) {
                $code = $ligne['code'] ?? null;
                $tariff = $code
                    ? ServiceTariff::where('code', $code)->first()
                    : ServiceTariff::where('categorie', $ligne['categorie'])->where('libelle', $ligne['libelle'])->first();

                if ($tariff) {
                    $tariff->update(['libelle' => $ligne['libelle'], 'prix_unitaire' => $ligne['prix_unitaire']]);
                    $modifies += $tariff->wasChanged() ? 1 : 0;

                    continue;
                }

                ServiceTariff::create([
                    'code' => $code ?? ServiceTariff::generateCode($ligne['categorie'], $ligne['libelle']),
                    'categorie' => $ligne['categorie'],
                    'libelle' => $ligne['libelle'],
                    'prix_unitaire' => $ligne['prix_unitaire'],
                ]);
                $crees++;
            }

            return ['crees' => $crees, 'modifies' => $modifies, 'inchanges' => count($lignes) - $crees - $modifies];
        });

        return response()->json(['data' => $bilan]);
    }

    public function show(ServiceTariff $serviceTariff): ServiceTariffResource
    {
        return new ServiceTariffResource($serviceTariff);
    }

    public function update(ServiceTariffRequest $request, ServiceTariff $serviceTariff): ServiceTariffResource
    {
        $serviceTariff->update($request->validated());

        return new ServiceTariffResource($serviceTariff);
    }

    public function destroy(ServiceTariff $serviceTariff): JsonResponse
    {
        abort_if($serviceTariff->isUsed(), 422, 'Ce tarif est déjà utilisé dans des dossiers : désactivez-le au lieu de le supprimer.');

        $serviceTariff->delete();

        return response()->json(null, 204);
    }
}
