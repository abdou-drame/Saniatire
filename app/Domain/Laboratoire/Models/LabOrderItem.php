<?php

namespace App\Domain\Laboratoire\Models;

use App\Domain\Facturation\Models\ServiceTariff;
use App\Domain\Shared\Billing\Billable;
use App\Domain\Shared\Billing\HasChosenTariff;
use Database\Factories\LabOrderItemFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

/**
 * One requested analysis line on a lab_order. Tenant isolation is
 * inherited through lab_order_id, same pattern as ConsultationDiagnosis
 * under Consultation — no BelongsToTenant of its own.
 */
class LabOrderItem extends Model implements Billable, HasChosenTariff
{
    /** @use HasFactory<LabOrderItemFactory> */
    use HasFactory, LogsActivity;

    protected $fillable = [
        'lab_order_id',
        'loinc_code_id',
        'service_tariff_id',
        'libelle',
        'status',
    ];

    public function labOrder(): BelongsTo
    {
        return $this->belongsTo(LabOrder::class);
    }

    public function loincCode(): BelongsTo
    {
        return $this->belongsTo(LoincCode::class);
    }

    public function serviceTariff(): BelongsTo
    {
        return $this->belongsTo(ServiceTariff::class);
    }

    /** Nom à afficher, que l'analyse vienne de la grille de la structure ou de LOINC. */
    public function displayLabel(): ?string
    {
        return $this->libelle ?? $this->loincCode?->label;
    }

    public function chosenTariff(): ?ServiceTariff
    {
        return $this->serviceTariff;
    }

    public function billingPatientId(): int
    {
        return $this->labOrder->patient_id;
    }

    public function billingStructureId(): int
    {
        return $this->labOrder->structure_id;
    }

    public function billingCategorie(): string
    {
        return ServiceTariff::CATEGORIE_LABORATOIRE;
    }

    public function billingLibelle(): string
    {
        return $this->displayLabel() ?? 'Analyse de laboratoire';
    }

    public function billingTariffCode(): string
    {
        return $this->serviceTariff->code ?? ServiceTariff::CODE_LABORATOIRE_GENERIQUE;
    }

    public function billingQuantite(): int
    {
        return 1;
    }

    public function result(): HasOne
    {
        return $this->hasOne(LabResult::class);
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnlyDirty()
            ->logFillable()
            ->useLogName('lab_order_item');
    }
}
