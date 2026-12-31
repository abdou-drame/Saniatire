<?php

namespace App\Domain\Facturation\Models;

use App\Domain\Patient\Models\Patient;
use App\Domain\Shared\Billing\Billable;
use App\Domain\Shared\Billing\HasChosenTariff;
use App\Domain\Shared\Tenancy\BelongsToTenant;
use App\Domain\User\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

/**
 * Acte réalisé qui n'a pas de module clinique dédié (suture, pansement,
 * nébulisation, accouchement simple...). Le prix vient toujours de la
 * grille tarifaire, jamais d'une saisie libre.
 */
class PerformedAct extends Model implements Billable, HasChosenTariff
{
    use BelongsToTenant, LogsActivity;

    protected $fillable = [
        'structure_id',
        'patient_id',
        'service_tariff_id',
        'performed_by',
        'libelle',
        'quantite',
        'notes',
        'performed_at',
        'cancelled_at',
    ];

    protected function casts(): array
    {
        return [
            'performed_at' => 'datetime',
            'cancelled_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function serviceTariff(): BelongsTo
    {
        return $this->belongsTo(ServiceTariff::class);
    }

    public function performer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'performed_by');
    }

    public function billableItem(): MorphOne
    {
        return $this->morphOne(BillableItem::class, 'billable');
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnlyDirty()
            ->logFillable()
            ->useLogName('performed_act');
    }

    public function chosenTariff(): ?ServiceTariff
    {
        return $this->serviceTariff;
    }

    public function billingPatientId(): int
    {
        return $this->patient_id;
    }

    public function billingStructureId(): int
    {
        return $this->structure_id;
    }

    public function billingCategorie(): string
    {
        return ServiceTariff::CATEGORIE_ACTE;
    }

    public function billingLibelle(): string
    {
        return $this->libelle;
    }

    public function billingTariffCode(): string
    {
        return (string) $this->serviceTariff?->code;
    }

    public function billingQuantite(): int
    {
        return $this->quantite;
    }
}
