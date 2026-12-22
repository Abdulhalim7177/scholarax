<?php

namespace Database\Factories;

use App\Models\AdminAuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AdminAuditLog>
 */
class AdminAuditLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'admin_id' => User::factory()->admin(),
            'action' => fake()->randomElement([
                'user.role_updated',
                'user.suspended',
                'mentor.verified',
                'mentor.rejected',
                'application.status_updated',
                'scholarship.archived',
                'moderation.resolved',
            ]),
            'subject_type' => null,
            'subject_id' => null,
            'description' => fake()->sentence(12),
            'metadata' => null,
        ];
    }
}
