<?php

declare(strict_types=1);

namespace App\Tests\Unit\Entity;

use App\Entity\Maintenance;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Intervention dates carry no time of day (#173). */
final class MaintenanceDatesTest extends TestCase
{
    /** @return iterable<string, array{string}> */
    public static function businessDates(): iterable
    {
        foreach (['plannedAt', 'startedAt', 'finishedAt', 'nextDueAt'] as $property) {
            yield $property => [$property];
        }
    }

    #[DataProvider('businessDates')]
    public function testBusinessDatesAreStoredAsDates(string $property): void
    {
        $attributes = (new \ReflectionProperty(Maintenance::class, $property))
            ->getAttributes(ORM\Column::class);

        self::assertCount(1, $attributes);
        self::assertSame(Types::DATE_IMMUTABLE, $attributes[0]->newInstance()->type);
    }

    public function testAuditTimestampsKeepTheirTime(): void
    {
        foreach (['createdAt', 'updatedAt'] as $property) {
            $attributes = (new \ReflectionProperty(Maintenance::class, $property))
                ->getAttributes(ORM\Column::class);

            self::assertSame(Types::DATETIME_IMMUTABLE, $attributes[0]->newInstance()->type);
        }
    }

    public function testTheTimeOfDayIsDroppedOnAssignment(): void
    {
        $maintenance = (new Maintenance())
            ->setPlannedAt(new \DateTimeImmutable('2027-05-02 15:30:45'))
            ->setStartedAt(new \DateTimeImmutable('2027-05-03 08:00:00'))
            ->setFinishedAt(new \DateTimeImmutable('2027-05-04 23:59:59'))
            ->setNextDueAt(new \DateTimeImmutable('2028-05-04 12:00:00'));

        self::assertSame('2027-05-02 00:00:00', $maintenance->getPlannedAt()?->format('Y-m-d H:i:s'));
        self::assertSame('2027-05-03 00:00:00', $maintenance->getStartedAt()?->format('Y-m-d H:i:s'));
        self::assertSame('2027-05-04 00:00:00', $maintenance->getFinishedAt()?->format('Y-m-d H:i:s'));
        self::assertSame('2028-05-04 00:00:00', $maintenance->getNextDueAt()?->format('Y-m-d H:i:s'));
    }

    public function testNullDatesStayNull(): void
    {
        $maintenance = (new Maintenance())->setPlannedAt(null)->setFinishedAt(null);

        self::assertNull($maintenance->getPlannedAt());
        self::assertNull($maintenance->getFinishedAt());
    }
}
