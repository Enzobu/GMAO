<?php

namespace App\Tests\Unit\Controller\Api;

use ArrayObject;
use App\Controller\Api\DashboardController;
use App\Entity\Maintenance;
use App\Entity\MaintenancePlan;
use App\Entity\MaintenanceType;
use App\Entity\User;
use App\Entity\Vehicle;
use App\Entity\VehicleInspection;
use App\Entity\VehicleInsurance;
use App\Service\DashboardService;
use App\Tests\Unit\Controller\ControllerTestContainer;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query;
use Doctrine\ORM\QueryBuilder;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Security\Core\Authentication\Token\Storage\TokenStorageInterface;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\AuthorizationCheckerInterface;

final class DashboardControllerTest extends TestCase
{
    public function testReturnsUnauthenticatedWhenNoTokenExists(): void
    {
        $storage = $this->createMock(TokenStorageInterface::class);
        $storage->method('getToken')->willReturn(null);
        $controller = new DashboardController(new DashboardService($this->createMock(EntityManagerInterface::class), $this->authorizationChecker(false)));
        $controller->setContainer(new ControllerTestContainer(['security.token_storage' => $storage]));

        $response = $controller(new Request());

        self::assertSame(401, $response->getStatusCode());
        self::assertSame(['message' => 'Unauthenticated'], json_decode($response->getContent(), true));
    }

    public function testReturnsDashboardForUser(): void
    {
        $today = new \DateTimeImmutable('today');
        $vehicle = (new Vehicle())->setName('clio')->setRegistration('ab-123-cd');
        $maintenanceType = (new MaintenanceType())->setName('Vidange');

        $plannedToday = (new Maintenance())
            ->setVehicle($vehicle)
            ->setMaintenanceType($maintenanceType)
            ->setPlannedAt($today);
        $plannedWithoutRelations = (new Maintenance())->setPlannedAt(null);
        $finishedWithoutDate = (new Maintenance())
            ->setVehicle($vehicle)
            ->setMaintenanceType($maintenanceType)
            ->setFinishedAt(null);
        $insurance = (new VehicleInsurance())
            ->setVehicle($vehicle)
            ->setProviderName('MAIF')
            ->setEndDate($today->modify('-2 days'))
            ->setCreatedAt($today->modify('-3 days'));
        $inspection = (new VehicleInspection())
            ->setVehicle($vehicle)
            ->setValidUntil($today->modify('+5 days'))
            ->setInspectionDate($today->modify('-1 day'));

        // Annual oil change last done 12 months minus 10 days ago: due in 10 days.
        $annualPlan = (new MaintenancePlan())
            ->setVehicle($vehicle)
            ->setMaintenanceType($maintenanceType)
            ->setIntervalMonths(12)
            ->setLastDoneAt($today->modify('-12 months')->modify('+10 days'));
        // Due in 6 months: still up to date, must not be listed.
        $healthyPlan = (new MaintenancePlan())
            ->setVehicle($vehicle)
            ->setMaintenanceType($maintenanceType)
            ->setIntervalMonths(12)
            ->setLastDoneAt($today->modify('-6 months'));
        // Mileage only: 800 km left (vehicle at 49 200 km, due at 50 000 km).
        $mileageVehicle = (new Vehicle())->setName('golf')->setRegistration('cd-456-ef')->setLastMileage(49200);
        $mileagePlan = (new MaintenancePlan())
            ->setVehicle($mileageVehicle)
            ->setMaintenanceType($maintenanceType)
            ->setIntervalMileage(10000)
            ->setLastDoneMileage(40000);
        // Overdue by date for a plan without any name or vehicle id: still shown.
        $stalePlan = (new MaintenancePlan())
            ->setIntervalMonths(6)
            ->setLastDoneAt($today->modify('-8 months'));

        $this->setId($vehicle, 7);
        $this->setId($mileageVehicle, 8);
        $this->setId($annualPlan, 21);
        $this->setId($mileagePlan, 22);
        $this->setId($plannedToday, 11);
        $this->setId($insurance, 12);
        $this->setId($inspection, 13);

        $queryBuilderCalls = new ArrayObject();
        $entityManager = $this->entityManagerForResults([
            ['result' => [$plannedToday, $plannedWithoutRelations]],
            ['result' => [$insurance]],
            ['result' => [$inspection]],
            ['result' => [$annualPlan, $healthyPlan, $mileagePlan, $stalePlan]],
            ['result' => [$finishedWithoutDate]],
            ['result' => [$insurance]],
            ['result' => [$inspection]],
            ['scalar' => '4'],
            ['scalar' => '9'],
            ['result' => [$vehicle, new Vehicle()]],
            ['column' => [1]],
            ['result' => []],
            ['result' => [
                // Today, not "one month ago": in January that month belongs to the previous year.
                ['finishedAt' => $today],
                ['finishedAt' => null],
                ['finishedAt' => 'ignored'],
            ]],
        ], $queryBuilderCalls);

        $response = $this->controller(new User(), $entityManager)(new Request([
            'year' => $today->format('Y'),
        ]));
        $payload = json_decode($response->getContent(), true);

        self::assertSame(200, $response->getStatusCode());
        self::assertSame(4, $payload['stats']['vehicles']);
        self::assertSame(9, $payload['stats']['maintenances']);
        self::assertSame(['percentage' => 50, 'upToDateVehicles' => 1, 'totalVehicles' => 2], $payload['stats']['maintenanceHealth']);
        self::assertSame(7, $payload['stats']['alerts']);
        self::assertSame((int) $today->format('Y'), $payload['maintenanceHistoryYear']);
        self::assertCount(12, $payload['maintenanceHistory']);
        self::assertContains(1, array_column($payload['maintenanceHistory'], 'count'));

        self::assertSame('maintenance', $payload['upcoming'][0]['type']);
        self::assertSame('Entretien prévu', $payload['upcoming'][0]['title']);
        self::assertSame('Véhicule inconnu', $payload['upcoming'][0]['subtitle']);
        self::assertSame('', $payload['upcoming'][0]['date']);
        self::assertSame('maintenance_plan', $payload['upcoming'][1]['type']);
        self::assertSame('Plan d\'entretien', $payload['upcoming'][1]['title']);
        self::assertSame('danger', $payload['upcoming'][1]['severity']);
        self::assertStringStartsWith('En retard depuis', $payload['upcoming'][1]['meta']);
        self::assertSame('insurance', $payload['upcoming'][2]['type']);
        self::assertSame('danger', $payload['upcoming'][2]['severity']);
        self::assertSame('Expirée depuis 2 j', $payload['upcoming'][2]['meta']);
        self::assertSame('maintenance', $payload['upcoming'][3]['type']);
        self::assertSame('Prévu aujourd\'hui', $payload['upcoming'][3]['meta']);
        self::assertSame('Expire dans 5 j', $payload['upcoming'][5]['meta']);

        // The annual plan due in 10 days is listed (regression: it used to be
        // visible on the vehicle page only); the up-to-date plan is not.
        self::assertSame('maintenance_plan', $payload['upcoming'][6]['type']);
        self::assertSame('Plan Vidange', $payload['upcoming'][6]['title']);
        self::assertSame('warning', $payload['upcoming'][6]['severity']);
        self::assertSame('Dû dans 10 j', $payload['upcoming'][6]['meta']);
        self::assertSame($today->modify('+10 days')->format('Y-m-d'), $payload['upcoming'][6]['date']);
        self::assertSame([21, 7], [$payload['upcoming'][6]['id'], $payload['upcoming'][6]['vehicleId']]);
        self::assertCount(7, $payload['upcoming']);

        // A plan triggered by mileage only is dated today.
        self::assertSame('maintenance_plan', $payload['upcoming'][4]['type']);
        self::assertSame('Dans 800 km', $payload['upcoming'][4]['meta']);
        self::assertSame($today->format('Y-m-d'), $payload['upcoming'][4]['date']);
        self::assertSame([22, 8], [$payload['upcoming'][4]['id'], $payload['upcoming'][4]['vehicleId']]);

        // Ids used by the front to link each item to its page.
        self::assertSame(['id' => null, 'vehicleId' => null], [
            'id' => $payload['upcoming'][0]['id'],
            'vehicleId' => $payload['upcoming'][0]['vehicleId'],
        ]);
        self::assertSame([12, 7], [$payload['upcoming'][2]['id'], $payload['upcoming'][2]['vehicleId']]);
        self::assertSame([11, 7], [$payload['upcoming'][3]['id'], $payload['upcoming'][3]['vehicleId']]);
        self::assertSame([13, 7], [$payload['upcoming'][5]['id'], $payload['upcoming'][5]['vehicleId']]);
        self::assertSame([13, 7], [$payload['recentActivity'][0]['id'], $payload['recentActivity'][0]['vehicleId']]);
        self::assertSame([12, 7], [$payload['recentActivity'][1]['id'], $payload['recentActivity'][1]['vehicleId']]);

        self::assertSame('inspection', $payload['recentActivity'][0]['type']);
        self::assertSame('insurance', $payload['recentActivity'][1]['type']);
        self::assertSame('maintenance', $payload['recentActivity'][2]['type']);
        self::assertSame('', $payload['recentActivity'][2]['date']);
        self::assertSame('', $payload['recentActivity'][2]['meta']);
        self::assertQueryConditionContains(
            $queryBuilderCalls,
            'newerInspection.vehicle = vi.vehicle',
        );
        self::assertQueryConditionContains(
            $queryBuilderCalls,
            'newerInspection.inspectionDate > vi.inspectionDate',
        );
    }

    public function testVehicleWithAnOverdueMaintenancePlanIsNotUpToDate(): void
    {
        $today = new \DateTimeImmutable('today');
        $lateVehicle = (new Vehicle())->setLastMileage(70000);
        $this->setId($lateVehicle, 2);
        $healthyVehicle = (new Vehicle())->setLastMileage(10000);
        $this->setId($healthyVehicle, 3);

        $overduePlan = (new MaintenancePlan())
            ->setVehicle($lateVehicle)
            ->setIntervalMileage(10000)
            ->setLastDoneMileage(50000)
            ->setLastDoneAt($today->modify('-1 month'));
        $upToDatePlan = (new MaintenancePlan())
            ->setVehicle($healthyVehicle)
            ->setIntervalMileage(10000)
            ->setLastDoneMileage(5000)
            ->setLastDoneAt($today->modify('-1 month'));

        $entityManager = $this->entityManagerForResults([
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['scalar' => '2'],
            ['scalar' => '0'],
            ['result' => [$lateVehicle, $healthyVehicle]],
            ['column' => []],
            ['result' => [$overduePlan, $upToDatePlan]],
            ['result' => []],
        ]);

        $response = $this->controller(new User(), $entityManager)(new Request([
            'year' => $today->format('Y'),
        ]));
        $payload = json_decode($response->getContent(), true);

        // No late intervention: only the vehicle whose plan is overdue counts as late.
        self::assertSame(
            ['percentage' => 50, 'upToDateVehicles' => 1, 'totalVehicles' => 2],
            $payload['stats']['maintenanceHealth'],
        );
    }

    public function testKeepsDueSoonPlansEvenWhenManyItemsAreOverdue(): void
    {
        $today = new \DateTimeImmutable('today');
        $vehicle = (new Vehicle())->setName('clio')->setRegistration('ab-123-cd');
        $maintenanceType = (new MaintenanceType())->setName('Vidange');
        $this->setId($vehicle, 7);

        // Ten overdue interventions come first in the date order.
        $overdue = [];
        foreach (range(1, 10) as $index) {
            $overdue[] = (new Maintenance())
                ->setVehicle($vehicle)
                ->setMaintenanceType($maintenanceType)
                ->setPlannedAt($today->modify(sprintf('-%d days', $index)));
        }

        $plan = (new MaintenancePlan())
            ->setVehicle($vehicle)
            ->setMaintenanceType($maintenanceType)
            ->setIntervalMonths(12)
            ->setLastDoneAt($today->modify('-12 months')->modify('+13 days'));
        $this->setId($plan, 30);

        $entityManager = $this->entityManagerForResults([
            ['result' => $overdue],
            ['result' => []],
            ['result' => []],
            ['result' => [$plan]],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['scalar' => '0'],
            ['scalar' => '0'],
            ['result' => []],
            ['result' => []],
        ]);

        $response = $this->controller(new User(), $entityManager)(new Request([
            'year' => $today->format('Y'),
        ]));
        $payload = json_decode($response->getContent(), true);

        // Used to be cut at 8 items, which hid the plan behind the late ones.
        self::assertSame(11, $payload['stats']['alerts']);
        self::assertCount(11, $payload['upcoming']);
        self::assertSame('maintenance_plan', $payload['upcoming'][10]['type']);
        self::assertSame('Dû dans 13 j', $payload['upcoming'][10]['meta']);
    }

    public function testReturnsDashboardForAdminWithoutUserRestrictionsOrVehicles(): void
    {
        $entityManager = $this->entityManagerForResults([
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['scalar' => '0'],
            ['scalar' => '0'],
            ['result' => []],
            ['result' => []],
        ]);

        $response = $this->controller(
            (new User())->setRoles(['ROLE_ADMIN']),
            $entityManager,
            true,
        )(new Request(['year' => '1899']));
        $payload = json_decode($response->getContent(), true);

        self::assertSame(200, $response->getStatusCode());
        self::assertSame(['percentage' => 100, 'upToDateVehicles' => 0, 'totalVehicles' => 0], $payload['stats']['maintenanceHealth']);
        self::assertSame(1900, $payload['maintenanceHistoryYear']);
        self::assertSame(0, $payload['stats']['alerts']);
        self::assertSame([], $payload['upcoming']);
        self::assertSame([], $payload['recentActivity']);
    }

    public function testInvalidHistoryYearFallsBackToCurrentYear(): void
    {
        $entityManager = $this->entityManagerForResults([
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['result' => []],
            ['scalar' => '0'],
            ['scalar' => '0'],
            ['result' => []],
            ['result' => []],
        ]);

        $response = $this->controller(new User(), $entityManager)(
            new Request(['year' => 'invalid']),
        );
        $payload = json_decode($response->getContent(), true);

        self::assertSame((int) (new \DateTimeImmutable())->format('Y'), $payload['maintenanceHistoryYear']);
    }

    /**
     * @param list<array{scalar?:string,result?:array<int, mixed>,column?:array<int, mixed>}> $results
     */
    private function entityManagerForResults(
        array $results,
        ?ArrayObject $calls = null,
    ): EntityManagerInterface
    {
        $queryBuilders = array_map(
            fn (array $result): QueryBuilder => $this->queryBuilderForResult(
                $result,
                $calls,
            ),
            $results,
        );

        $entityManager = $this->createMock(EntityManagerInterface::class);
        $entityManager->expects(self::exactly(count($queryBuilders)))
            ->method('createQueryBuilder')
            ->willReturnOnConsecutiveCalls(...$queryBuilders);

        return $entityManager;
    }

    /**
     * @param array{scalar?:string,result?:array<int, mixed>,column?:array<int, mixed>} $result
     */
    private function queryBuilderForResult(
        array $result,
        ?ArrayObject $calls = null,
    ): QueryBuilder
    {
        $query = new class($result) extends Query {
            /**
             * @param array{scalar?:string,result?:array<int, mixed>,column?:array<int, mixed>} $result
             */
            public function __construct(private readonly array $result) {}

            public function getSingleScalarResult(): mixed
            {
                return $this->result['scalar'] ?? null;
            }

            public function getSingleColumnResult(): array
            {
                return $this->result['column'] ?? [];
            }

            public function getResult(string|int $hydrationMode = self::HYDRATE_OBJECT): mixed
            {
                return $this->result['result'] ?? [];
            }
        };

        $queryBuilder = $this->createMock(QueryBuilder::class);
        foreach (['select', 'from', 'join', 'setParameter'] as $method) {
            $queryBuilder->method($method)->willReturnSelf();
        }
        $queryBuilder->method('andWhere')->willReturnCallback(
            function (string $condition) use ($calls, $queryBuilder): QueryBuilder {
                if ($calls !== null) {
                    $calls[] = ['andWhere', $condition];
                }

                return $queryBuilder;
            },
        );
        $queryBuilder->method('getQuery')->willReturn($query);

        return $queryBuilder;
    }

    /** @param ArrayObject<int, array{0:string, 1:string}> $calls */
    private static function assertQueryConditionContains(
        ArrayObject $calls,
        string $expected,
    ): void {
        foreach ($calls as [$method, $condition]) {
            if ($method === 'andWhere' && str_contains($condition, $expected)) {
                self::assertTrue(true);

                return;
            }
        }

        self::fail(sprintf('No query condition contains "%s".', $expected));
    }

    private function controller(User $user, EntityManagerInterface $entityManager, bool $isAdmin = false): DashboardController
    {
        $controller = new DashboardController(new DashboardService($entityManager, $this->authorizationChecker($isAdmin)));
        $controller->setContainer(new ControllerTestContainer([
            'security.token_storage' => $this->tokenStorage($user),
            'security.authorization_checker' => $this->authorizationChecker($isAdmin),
        ]));

        return $controller;
    }

    private function tokenStorage(User $user): TokenStorageInterface
    {
        $token = $this->createMock(TokenInterface::class);
        $token->method('getUser')->willReturn($user);
        $storage = $this->createMock(TokenStorageInterface::class);
        $storage->method('getToken')->willReturn($token);

        return $storage;
    }

    private function authorizationChecker(bool $isAdmin): AuthorizationCheckerInterface
    {
        $checker = $this->createMock(AuthorizationCheckerInterface::class);
        $checker->method('isGranted')->with('ROLE_ADMIN')->willReturn($isAdmin);

        return $checker;
    }

    private function setId(object $object, int $id): void
    {
        $property = new \ReflectionProperty($object, 'id');
        $property->setValue($object, $id);
    }
}
