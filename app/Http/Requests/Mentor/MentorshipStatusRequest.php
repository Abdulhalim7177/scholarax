<?php

namespace App\Http\Requests\Mentor;

use App\Enums\MentorshipStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MentorshipStatusRequest extends FormRequest
{
    /**
     * Determine whether the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules for the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(MentorshipStatus::class)->only([
                MentorshipStatus::Active,
                MentorshipStatus::Paused,
                MentorshipStatus::Completed,
            ])],
        ];
    }
}
