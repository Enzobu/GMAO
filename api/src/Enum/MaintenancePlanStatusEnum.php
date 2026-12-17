<?php

namespace App\Enum;

enum MaintenancePlanStatusEnum: string
{
    case Unknown = 'unknown';
    case Ok = 'ok';
    case DueSoon = 'due_soon';
    case Overdue = 'overdue';

    public function label(): string
    {
        return match ($this) {
            self::Unknown => 'À initialiser',
            self::Ok => 'À jour',
            self::DueSoon => 'Bientôt dû',
            self::Overdue => 'En retard',
        };
    }

    public function variant(): string
    {
        return match ($this) {
            self::Unknown => 'secondary',
            self::Ok => 'success',
            self::DueSoon => 'warning',
            self::Overdue => 'danger',
        };
    }
}
