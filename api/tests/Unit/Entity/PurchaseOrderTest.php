<?php

namespace App\Tests\Unit\Entity;

use App\Entity\Document;
use App\Entity\PurchaseOrder;
use App\Entity\Supplier;
use App\Entity\Vehicle;
use App\Tests\Unit\Support\UnitValidator;
use PHPUnit\Framework\TestCase;
use Symfony\Bridge\Doctrine\Validator\Constraints\UniqueEntity;

final class PurchaseOrderTest extends TestCase
{
    public function testDateIsStoredWithoutTime(): void
    {
        $order = (new PurchaseOrder())->setOrderedAt(new \DateTimeImmutable('2026-05-01 14:30:00'));

        self::assertSame('2026-05-01 00:00:00', $order->getOrderedAt()?->format('Y-m-d H:i:s'));
    }

    public function testBlankReferenceBecomesNull(): void
    {
        $order = (new PurchaseOrder())->setReference('  ');

        self::assertNull($order->getReference());
        self::assertSame('CMD-1', $order->setReference(' CMD-1 ')->getReference());
    }

    public function testVehiclesAreNotDuplicated(): void
    {
        $vehicle = new Vehicle();
        $order = (new PurchaseOrder())->addVehicle($vehicle)->addVehicle($vehicle);

        self::assertCount(1, $order->getVehicles());
        self::assertCount(0, $order->removeVehicle($vehicle)->getVehicles());
    }

    public function testDocumentsAreLinkedBothWays(): void
    {
        $order = new PurchaseOrder();
        $document = new Document();

        $order->addDocument($document)->addDocument($document);

        self::assertCount(1, $order->getDocuments());
        self::assertSame($order, $document->getPurchaseOrder());
        self::assertSame($order, $document->getParent());

        $order->removeDocument($document);

        self::assertNull($document->getPurchaseOrder());
    }

    public function testDateAndSupplierAreRequired(): void
    {
        $violations = UnitValidator::create()->validate(new PurchaseOrder());
        $messages = array_map(static fn ($v): string => (string) $v->getMessage(), iterator_to_array($violations));

        self::assertContains('La date est obligatoire.', $messages);
        self::assertContains('Le fournisseur est obligatoire.', $messages);
    }

    public function testValidOrderHasNoViolation(): void
    {
        $order = (new PurchaseOrder())
            ->setOrderedAt(new \DateTimeImmutable('2026-05-01'))
            ->setSupplier((new Supplier())->setName('Garage Dupont'));

        self::assertCount(0, UnitValidator::create()->validate($order));
    }

    public function testSupplierNameIsUniqueAndRequired(): void
    {
        $attributes = (new \ReflectionClass(Supplier::class))->getAttributes(UniqueEntity::class);

        self::assertCount(1, $attributes);
        self::assertSame(['name'], $attributes[0]->newInstance()->fields);
        self::assertCount(1, UnitValidator::create()->validate(new Supplier()));
    }
}
