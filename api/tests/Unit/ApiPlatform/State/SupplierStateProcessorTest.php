<?php

namespace App\Tests\Unit\ApiPlatform\State;

use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Post;
use App\ApiPlatform\State\SupplierStateProcessor;
use App\Entity\PurchaseOrder;
use App\Entity\Supplier;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class SupplierStateProcessorTest extends TestCase
{
    public function testReturnsNullForUnsupportedData(): void
    {
        $processor = new SupplierStateProcessor($this->createMock(EntityManagerInterface::class));

        self::assertNull($processor->process(new \stdClass(), new Post()));
    }

    public function testPersistsNewSupplierAndFlushes(): void
    {
        $supplier = new Supplier();
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::once())->method('persist')->with($supplier);
        $em->expects(self::once())->method('flush');

        self::assertSame($supplier, (new SupplierStateProcessor($em))->process($supplier, new Post()));
    }

    public function testDeleteSoftDeletesUnusedSupplier(): void
    {
        $supplier = new Supplier();
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::once())->method('flush');

        self::assertNull((new SupplierStateProcessor($em))->process($supplier, new Delete()));
        self::assertTrue($supplier->isDeleted());
    }

    public function testDeleteIgnoresOrdersAlreadyDeleted(): void
    {
        $supplier = new Supplier();
        $order = (new PurchaseOrder())->setSupplier($supplier)->setIsDeleted(true);
        $supplier->getOrders()->add($order);
        $em = $this->createMock(EntityManagerInterface::class);

        (new SupplierStateProcessor($em))->process($supplier, new Delete());

        self::assertTrue($supplier->isDeleted());
    }

    public function testDeleteThrowsConflictWhenAnOrderUsesTheSupplier(): void
    {
        $supplier = new Supplier();
        $supplier->getOrders()->add((new PurchaseOrder())->setSupplier($supplier));
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::never())->method('flush');

        $this->expectException(ConflictHttpException::class);

        (new SupplierStateProcessor($em))->process($supplier, new Delete());
    }
}
