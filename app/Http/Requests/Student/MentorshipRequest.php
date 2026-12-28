<?php

namespace App\Http\Requests\Student;

use App\Enums\UserRole;
use App\Models\MentorProfile;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class MentorshipRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->role === UserRole::Student;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'mentor_profile_id' => [
                'required',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! MentorProfile::query()->listed()->whereKey($value)->exists()) {
                        $fail(__('This mentor is not accepting requests.'));
                    }
                },
            ],
            'goals' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
