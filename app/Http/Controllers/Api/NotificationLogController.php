<?php

namespace App\Http\Controllers\Api;

use App\Domain\Notification\Models\Notification;
use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationLogResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Journal de notifications personnel — l'utilisateur connecté consulte
 * les notifications qui lui ont été envoyées (toutes structures confondues,
 * uniquement celles dont il est le notifiable).
 */
class NotificationLogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();

        $logs = Notification::query()
            ->where('notifiable_type', $user::class)
            ->where('notifiable_id', $user->id)
            ->whereIn('statut', ['envoyee', 'echouee'])
            ->orderByDesc('envoye_at')
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return NotificationLogResource::collection($logs);
    }
}
