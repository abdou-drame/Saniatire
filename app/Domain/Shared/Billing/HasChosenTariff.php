<?php

namespace App\Domain\Shared\Billing;

use App\Domain\Facturation\Models\ServiceTariff;

/**
 * Acte rattaché explicitement à une ligne de la grille tarifaire. Quand
 * chosenTariff() renvoie null, BillingService retombe sur la recherche
 * historique par billingTariffCode().
 */
interface HasChosenTariff
{
    public function chosenTariff(): ?ServiceTariff;
}
