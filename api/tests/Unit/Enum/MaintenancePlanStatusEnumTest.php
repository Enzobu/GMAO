<?php

namespace App\Tests\Unit\Enum;

use App\Enum\MaintenancePlanStatusEnum;
use PHPUnit\Framework\TestCase;

final class MaintenancePlanStatusEnumTest extends TestCase
{
    public function testCasesExposeExpectedValues(): void
    {
        self::assertSame(['unknown', 'ok', 'due_soon', 'overdue'], array_map(static fn (MaintenancePlanStatusEnum $case): string => $case->value, MaintenancePlanStatusEnum::cases()));
    }

    public function testEveryCaseHasALabel(): void
    {
        self::assertSame([
            'À initialiser',
            'À jour',
            'Bientôt dû',
            'En retard',
        ], array_map(static fn (MaintenancePlanStatusEnum $case): string => $case->label(), MaintenancePlanStatusEnum::cases()));
    }

    public function testEveryCaseHasAVariant(): void
    {
        self::assertSame([
            'secondary',
            'success',
            'warning',
            'danger',
        ], array_map(static fn (MaintenancePlanStatusEnum $case): string => $case->variant(), MaintenancePlanStatusEnum::cases()));
    }
}
