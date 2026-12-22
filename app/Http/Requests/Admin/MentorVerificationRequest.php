<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Enums\VerificationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MentorVerificationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->role === UserRole::Admin;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'decision' => [
                'nullable',
                Rule::in([VerificationStatus::Verified->value, VerificationStatus::Rejected->value]),
            ],
            'note' => [
                Rule::requiredIf($this->input('decision') === VerificationStatus::Rejected->value),
                'nullable',
                'string',
                'max:1000',
            ],
        ];
    }
}
