<?php

namespace App\Http\Controllers\Api;

use App\Domain\Facturation\Models\PerformedAct;
use App\Domain\Facturation\Models\ServiceTariff;
use App\Domain\Shared\Billing\BillingService;
use App\Http\Controllers\Controller;
use App\Http\Resources\PerformedActResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controllers\HasMiddleware;
use Illuminate\Routing\Controllers\Middleware;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PerformedActController extends Controller implements HasMiddleware
{
    public static function middleware(): array
    {
        return [
            new Middleware('permission:patients.view', only: ['index']),
            new Middleware('permission:patients.update|consultations.update|maternite.create|facturation.create', only: ['store', 'cancel']),
        ];
    }

    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['patient_id' => ['required', 'integer', 'exists:patients,id']]);

        $acts = PerformedAct::query()
            ->with(['performer', 'billableItem'])
            ->where('patient_id', $data['patient_id'])
            ->orderByDesc('performed_at')
            ->orderByDesc('id')
            ->limit(200)
            ->get();

        return PerformedActResource::collection($acts)->response();
    }

    public function store(Request $request, BillingService $billing): JsonResponse
    {
        $data = $request->validate([
            'patient_id' => ['required', 'integer', 'exists:patients,id'],
            'service_tariff_id' => [
                'required', 'integer',
                Rule::exists('service_tariffs', 'id')->where('categorie', ServiceTariff::CATEGORIE_ACTE)->where('actif', true),
            ],
            'quantite' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $act = DB::transaction(function () use ($data, $request, $billing) {
            $act = PerformedAct::create([
                ...$data,
                'libelle' => ServiceTariff::findOrFail($data['service_tariff_id'])->libelle,
                'performed_by' => $request->user()->id,
                'performed_at' => now(),
            ])->refresh();

            $billing->recordService($act);

            return $act;
        });

        return (new PerformedActResource($act->load(['performer', 'billableItem'])))->response()->setStatusCode(201);
    }

    /**
     * Correction d'une erreur de saisie. L'acte est conservé (traçabilité),
     * seule sa ligne à facturer est annulée — impossible une fois facturée.
     */
    public function cancel(PerformedAct $performedAct): PerformedActResource
    {
        DB::transaction(function () use ($performedAct) {
            $item = $performedAct->billableItem()->lockForUpdate()->first();

            abort_if($performedAct->cancelled_at !== null, 422, 'Cet acte est déjà annulé.');
            abort_if($item?->statut === 'facturee', 422, "Cet acte est déjà facturé : annulez d'abord la facture.");

            $item?->update(['statut' => 'annulee']);
            $performedAct->update(['cancelled_at' => now()]);
        });

        return new PerformedActResource($performedAct->load(['performer', 'billableItem']));
    }
}
