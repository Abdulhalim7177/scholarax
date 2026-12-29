<?php

namespace App\Http\Requests\Student;

use App\Enums\BuilderTemplateType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBuilderDocumentRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::enum(BuilderTemplateType::class)],
            'title' => ['nullable', 'string', 'max:120'],
            'builder_template_id' => [
                'nullable',
                'integer',
                Rule::exists('builder_templates', 'id')
                    ->where('type', $this->string('type')->toString())
                    ->where('is_active', true),
            ],
            'use_profile' => ['boolean'],
        ];
    }
}
