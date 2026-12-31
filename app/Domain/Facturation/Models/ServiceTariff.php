<?php

namespace App\Domain\Facturation\Models;

use App\Domain\Consultation\Models\Consultation;
use App\Domain\Laboratoire\Models\LabOrderItem;
use App\Domain\Shared\Tenancy\BelongsToTenant;
use Database\Factories\ServiceTariffFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Traits\LogsActivity;

class ServiceTariff extends Model
{
    /** @use HasFactory<ServiceTariffFactory> */
    use BelongsToTenant, HasFactory, LogsActivity;

    public const CATEGORIE_CONSULTATION = 'consultation';

    public const CATEGORIE_LABORATOIRE = 'laboratoire';

    public const CATEGORIE_ACTE = 'acte';

    /** Tarif unique historique, appliqué quand aucune analyse précise n'est choisie. */
    public const CODE_LABORATOIRE_GENERIQUE = 'LABORATOIRE_ANALYSE';

    protected $fillable = [
        'structure_id',
        'code',
        'libelle',
        'categorie',
        'prix_unitaire',
        'actif',
    ];

    protected function casts(): array
    {
        return [
            'prix_unitaire' => 'decimal:2',
            'actif' => 'boolean',
        ];
    }

    /**
     * Code interne d'un tarif créé sans code. Le tiret garantit qu'il ne
     * peut pas entrer en collision avec un code générique (tous en
     * MAJUSCULES_SOULIGNE), qui déclencherait un tarif par défaut.
     */
    public static function generateCode(string $categorie, string $libelle): string
    {
        $prefix = Str::upper(Str::substr(Str::slug($categorie), 0, 4)).'-';
        $base = $prefix.Str::upper(Str::limit(Str::slug($libelle) ?: 'tarif', 80, ''));
        $code = $base;

        for ($i = 2; static::where('code', $code)->exists(); $i++) {
            $code = "{$base}-{$i}";
        }

        return $code;
    }

    /** Un tarif déjà choisi dans un dossier se désactive, il ne se supprime pas. */
    public function isUsed(): bool
    {
        return LabOrderItem::where('service_tariff_id', $this->id)->exists()
            || Consultation::withTrashed()->where('service_tariff_id', $this->id)->exists()
            || PerformedAct::where('service_tariff_id', $this->id)->exists();
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logOnlyDirty()
            ->logFillable()
            ->useLogName('service_tariff');
    }
}
