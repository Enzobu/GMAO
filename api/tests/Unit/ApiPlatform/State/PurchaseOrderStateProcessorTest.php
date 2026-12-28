<?php

namespace App\Tests\Unit\ApiPlatform\State;

use ApiPlatform\Metadata\Delete;
use ApiPlatform\Metadata\Post;
use App\ApiPlatform\State\PurchaseOrderStateProcessor;
use App\Entity\PurchaseOrder;
use App\Entity\Supplier;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

final class PurchaseOrderStateProcessorTest extends TestCase
{
    public function testReturnsNullForUnsupportedData(): void
    {
        $processor = new PurchaseOrderStateProcessor($this->createMock(EntityManagerInterface::class));

        self::assertNull($processor->process(new \stdClass(), new Post()));
    }

    public function testPersistsNewOrderAndFlushes(): void
    {
        $order = (new PurchaseOrder())->setSupplier(new Supplier());
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::once())->method('persist')->with($order);
        $em->expects(self::once())->method('flush');

        self::assertSame($order, (new PurchaseOrderStateProcessor($em))->process($order, new Post()));
    }

    public function testRejectsDeletedSupplier(): void
    {
        $order = (new PurchaseOrder())->setSupplier((new Supplier())->setIsDeleted(true));
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::never())->method('flush');

        $this->expectException(ConflictHttpException::class);

        (new PurchaseOrderStateProcessor($em))->process($order, new Post());
    }

    public function testDeleteIsSoft(): void
    {
        $order = new PurchaseOrder();
        $em = $this->createMock(EntityManagerInterface::class);
        $em->expects(self::never())->method('remove');
        $em->expects(self::once())->method('flush');

        self::assertNull((new PurchaseOrderStateProcessor($em))->process($order, new Delete()));
        self::assertTrue($order->isDeleted());
    }
}
