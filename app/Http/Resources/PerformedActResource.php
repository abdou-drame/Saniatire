<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PerformedActResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'patient_id' => $this->patient_id,
            'service_tariff_id' => $this->service_tariff_id,
            'libelle' => $this->libelle,
            'quantite' => $this->quantite,
            'notes' => $this->notes,
            'performed_at' => $this->performed_at,
            'cancelled_at' => $this->cancelled_at,
            'performer_label' => $this->whenLoaded('performer', fn () => $this->performer
                ? trim("{$this->performer->first_name} {$this->performer->last_name}")
                : null),
            'montant_total' => $this->whenLoaded('billableItem', fn () => $this->billableItem?->montant_total),
            'billing_statut' => $this->whenLoaded('billableItem', fn () => $this->billableItem?->statut),
        ];
    }
}
