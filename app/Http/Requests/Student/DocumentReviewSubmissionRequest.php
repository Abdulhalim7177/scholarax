<?php

namespace App\Http\Requests\Student;

use App\Enums\MentorshipStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DocumentReviewSubmissionRequest extends FormRequest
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
            'mentorship_id' => [
                'required',
                'integer',
                Rule::exists('mentorships', 'id')->where('student_id', $this->user()?->id)
                    ->where('status', MentorshipStatus::Active->value),
            ],
        ];
    }
}
