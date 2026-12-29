<?php

namespace App\Http\Requests\Settings;

use App\Enums\EmailTopic;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class EmailSettingsRequest extends FormRequest
{
    /**
     * Get the validation rules for the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'topics' => ['present', 'array'],
            'topics.*' => ['string', Rule::enum(EmailTopic::class)],
        ];
    }
}
