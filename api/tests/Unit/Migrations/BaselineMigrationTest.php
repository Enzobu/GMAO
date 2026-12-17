<?php

declare(strict_types=1);

namespace App\Tests\Unit\Migrations;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Platforms\AbstractPlatform;
use Doctrine\DBAL\Schema\AbstractSchemaManager;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\Exception\AbortMigration;
use Doctrine\Migrations\Exception\IrreversibleMigration;
use Doctrine\Migrations\Exception\SkipMigration;
use DoctrineMigrations\Version20261217100000;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;

require_once __DIR__.'/../../../migrations/Version20261217100000.php';

final class BaselineMigrationTest extends TestCase
{
    /** @param list<string> $existingTables */
    private function migration(array $existingTables): Version20261217100000
    {
        $schemaManager = $this->createMock(AbstractSchemaManager::class);
        $schemaManager->method('tablesExist')->willReturnCallback(
            static fn (array $tables): bool => [] === array_diff($tables, $existingTables),
        );

        $connection = $this->createMock(Connection::class);
        $connection->method('createSchemaManager')->willReturn($schemaManager);
        $connection->method('getDatabasePlatform')->willReturn($this->createMock(AbstractPlatform::class));

        return new Version20261217100000($connection, new NullLogger());
    }

    public function testCreatesTheWholeSchemaOnAnEmptyDatabase(): void
    {
        $migration = $this->migration([]);
        $migration->up(new Schema());

        $statements = array_map(static fn ($query): string => $query->getStatement(), $migration->getSql());
        self::assertCount(39, $statements);
        self::assertCount(17, array_filter($statements, static fn (string $sql): bool => str_starts_with($sql, 'CREATE TABLE')));
        self::assertCount(22, array_filter($statements, static fn (string $sql): bool => str_starts_with($sql, 'ALTER TABLE')));
        self::assertNotEmpty(array_filter($statements, static fn (string $sql): bool => str_starts_with($sql, 'CREATE TABLE maintenance_plan')));
    }

    public function testDoesNotTouchAnExistingDatabase(): void
    {
        $all = $this->tablesOfBaseline();

        $this->expectException(SkipMigration::class);
        $this->migration($all)->up(new Schema());
    }

    public function testRefusesAPartiallyInitializedDatabase(): void
    {
        $this->expectException(AbortMigration::class);
        $this->migration(['vehicle'])->up(new Schema());
    }

    public function testBaselineCannotBeReverted(): void
    {
        $this->expectException(IrreversibleMigration::class);
        $this->migration([])->down(new Schema());
    }

    public function testIsNotTransactional(): void
    {
        self::assertFalse($this->migration([])->isTransactional());
    }

    /** @return list<string> */
    private function tablesOfBaseline(): array
    {
        $constant = new \ReflectionClassConstant(Version20261217100000::class, 'TABLES');

        return $constant->getValue();
    }
}
