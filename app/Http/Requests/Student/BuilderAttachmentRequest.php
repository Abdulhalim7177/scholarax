<?php

namespace App\Http\Requests\Student;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BuilderAttachmentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'application_id' => [
                'required',
                'integer',
                Rule::exists('applications', 'id')
                    ->where('student_id', $this->user()?->id)
                    ->whereNull('deleted_at'),
            ],
            // An attached builder document that this one takes the place of.
            'replaces' => [
                'nullable',
                'integer',
                Rule::exists('application_documents', 'id')
                    ->where('application_id', $this->integer('application_id'))
                    ->whereNotNull('builder_document_id'),
            ],
        ];
    }
}
