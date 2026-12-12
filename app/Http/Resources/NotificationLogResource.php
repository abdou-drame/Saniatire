<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NotificationLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => $this->id,
            'type_evenement'  => $this->type_evenement,
            'canal'           => $this->canal,
            'sujet_final'     => $this->sujet_final,
            'statut'          => $this->statut,
            'envoye_at'       => $this->envoye_at,
            'created_at'      => $this->created_at,
        ];
    }
}
