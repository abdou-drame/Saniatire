<?php

namespace App\Http\Controllers;

abstract class Controller
{
    /** Taille de page demandée par le client, bornée ; 15 par défaut comme paginate(). */
    protected function perPage(): int
    {
        return min(1000, max(1, request()->integer('per_page', 15)));
    }
}
