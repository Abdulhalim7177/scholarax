<?php

use App\Http\Controllers\AdminActivityController;
use App\Http\Controllers\AdminApplicationController;
use App\Http\Controllers\AdminContentController;
use App\Http\Controllers\AdminDashboardController;
use App\Http\Controllers\AdminMentorController;
use App\Http\Controllers\AdminMentorVerificationController;
use App\Http\Controllers\AdminModerationController;
use App\Http\Controllers\AdminReferenceDataController;
use App\Http\Controllers\AdminReportController;
use App\Http\Controllers\AdminScholarshipController;
use App\Http\Controllers\AdminSettingController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\ApplicationController;
use App\Http\Controllers\ApplicationDocumentController;
use App\Http\Controllers\ApplicationTaskController;
use App\Http\Controllers\BuilderAttachmentController;
use App\Http\Controllers\BuilderController;
use App\Http\Controllers\BuilderPhotoController;
use App\Http\Controllers\ContentReportController;
use App\Http\Controllers\CvSopDocumentController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentReviewSubmissionController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\MentorDashboardController;
use App\Http\Controllers\MentorDirectoryController;
use App\Http\Controllers\MentorImpactController;
use App\Http\Controllers\MentorLearnerController;
use App\Http\Controllers\MentorMessageController;
use App\Http\Controllers\MentorProfileController;
use App\Http\Controllers\MentorRequestController;
use App\Http\Controllers\MentorReviewQueueController;
use App\Http\Controllers\MentorSessionController;
use App\Http\Controllers\MentorshipController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\SavedScholarshipController;
use App\Http\Controllers\ScholarshipController;
use App\Http\Controllers\Student\EducationController;
use App\Http\Controllers\Student\StudentProfileController;
use App\Http\Controllers\Student\TestScoreController;
use App\Http\Controllers\Student\WorkExperienceController;
use App\Http\Controllers\StudentMentorshipController;
use App\Http\Controllers\StudentMessageController;
use App\Http\Controllers\StudentSessionController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications');
    Route::patch('notifications', [NotificationController::class, 'readAll'])->name('notifications.read-all');
    Route::patch('notifications/{event}', [NotificationController::class, 'open'])->name('notifications.open');
    Route::get('scholarships', [ScholarshipController::class, 'index'])->name('scholarships.index');
    Route::get('scholarships/{scholarship}', [ScholarshipController::class, 'show'])->name('scholarships.show');
    Route::post('saved-scholarships/{scholarship}', [SavedScholarshipController::class, 'store'])->name('saved-scholarships.store');
    Route::delete('saved-scholarships/{scholarship}', [SavedScholarshipController::class, 'destroy'])->name('saved-scholarships.destroy');

    Route::get('profile', [StudentProfileController::class, 'edit'])->name('student-profile.edit');
    Route::patch('profile', [StudentProfileController::class, 'update'])->name('student-profile.update');
    Route::post('profile/educations', [EducationController::class, 'store'])->name('student-profile.educations.store');
    Route::patch('profile/educations/{education}', [EducationController::class, 'update'])->name('student-profile.educations.update');
    Route::delete('profile/educations/{education}', [EducationController::class, 'destroy'])->name('student-profile.educations.destroy');
    Route::post('profile/work-experiences', [WorkExperienceController::class, 'store'])->name('student-profile.work-experiences.store');
    Route::patch('profile/work-experiences/{workExperience}', [WorkExperienceController::class, 'update'])->name('student-profile.work-experiences.update');
    Route::delete('profile/work-experiences/{workExperience}', [WorkExperienceController::class, 'destroy'])->name('student-profile.work-experiences.destroy');
    Route::post('profile/test-scores', [TestScoreController::class, 'store'])->name('student-profile.test-scores.store');
    Route::patch('profile/test-scores/{testScore}', [TestScoreController::class, 'update'])->name('student-profile.test-scores.update');
    Route::delete('profile/test-scores/{testScore}', [TestScoreController::class, 'destroy'])->name('student-profile.test-scores.destroy');

    Route::get('applications', [ApplicationController::class, 'index'])->name('applications.index');
    Route::get('applications/create', [ApplicationController::class, 'create'])->name('applications.create');
    Route::post('applications', [ApplicationController::class, 'store'])->name('applications.store');
    Route::get('applications/{application}', [ApplicationController::class, 'show'])->name('applications.show');
    Route::patch('applications/{application}', [ApplicationController::class, 'update'])->name('applications.update');

    Route::post('applications/{application}/tasks', [ApplicationTaskController::class, 'store'])->name('application-tasks.store');
    Route::patch('applications/{application}/tasks/{task}', [ApplicationTaskController::class, 'update'])->name('application-tasks.update');
    Route::delete('applications/{application}/tasks/{task}', [ApplicationTaskController::class, 'destroy'])->name('application-tasks.destroy');

    Route::post('applications/{application}/documents', [ApplicationDocumentController::class, 'store'])->name('application-documents.store');
    Route::patch('applications/{application}/documents/{document}', [ApplicationDocumentController::class, 'update'])->name('application-documents.update');
    Route::delete('applications/{application}/documents/{document}', [ApplicationDocumentController::class, 'destroy'])->name('application-documents.destroy');
    Route::get('applications/{application}/documents/{document}/download', [ApplicationDocumentController::class, 'download'])->name('application-documents.download');

    Route::post('applications/{application}/documents/{document}/reviews', DocumentReviewSubmissionController::class)->name('application-documents.reviews.store');

    Route::get('mentors', [MentorDirectoryController::class, 'index'])->name('mentors.index');
    Route::get('mentors/{mentorProfile}', [MentorDirectoryController::class, 'show'])->name('mentors.show');
    Route::post('mentorships', [MentorshipController::class, 'store'])->middleware('throttle:10,1,mentorships.store')->name('mentorships.store');
    Route::post('mentorships/{mentorship}/sessions', [StudentSessionController::class, 'store'])->middleware('throttle:20,1,student-sessions.store')->name('student-sessions.store');
    Route::get('mentorships', [StudentMentorshipController::class, 'index'])->name('mentorships.index');
    Route::delete('mentorships/{mentorship}', [StudentMentorshipController::class, 'destroy'])->name('mentorships.destroy');
    Route::post('mentorships/{mentorship}/review', [StudentMentorshipController::class, 'review'])->name('mentorships.review');
    Route::patch('mentorship-sessions/{session}/cancel', [StudentSessionController::class, 'cancel'])->middleware('throttle:20,1,student-sessions.cancel')->name('student-sessions.cancel');
    Route::get('messages', [StudentMessageController::class, 'index'])->name('messages.index');
    Route::post('messages', [StudentMessageController::class, 'store'])->middleware('throttle:30,1')->name('messages.store');
    Route::post('content-reports', ContentReportController::class)->middleware('throttle:10,1')->name('content-reports.store');
    Route::get('cv-sop-builder', [BuilderController::class, 'index'])->name('cv-sop-builder');
    Route::get('cv-sop-builder/documents/{document}/preview', [BuilderController::class, 'preview'])->name('builder-documents.preview');
    Route::post('cv-sop-builder/documents', [CvSopDocumentController::class, 'store'])->middleware('throttle:20,1,builder-documents.store')->name('builder-documents.store');
    Route::get('cv-sop-builder/documents/{document}', [BuilderController::class, 'edit'])->name('builder-documents.edit');
    Route::patch('cv-sop-builder/documents/{document}', [CvSopDocumentController::class, 'update'])->name('builder-documents.update');
    Route::delete('cv-sop-builder/documents/{document}', [CvSopDocumentController::class, 'destroy'])->name('builder-documents.destroy');
    Route::post('cv-sop-builder/documents/{document}/duplicate', [CvSopDocumentController::class, 'duplicate'])->middleware('throttle:20,1,builder-documents.duplicate')->name('builder-documents.duplicate');
    Route::post('cv-sop-builder/documents/{document}/default', [CvSopDocumentController::class, 'makeDefault'])->name('builder-documents.default');
    Route::get('cv-sop-builder/documents/{document}/photo', [BuilderPhotoController::class, 'show'])->name('builder-documents.photo');
    Route::post('cv-sop-builder/documents/{document}/photo', [BuilderPhotoController::class, 'store'])->middleware('throttle:20,1,builder-photos.store')->name('builder-documents.photo.store');
    Route::delete('cv-sop-builder/documents/{document}/photo', [BuilderPhotoController::class, 'destroy'])->name('builder-documents.photo.destroy');
    Route::post('cv-sop-builder/documents/{document}/applications', [BuilderAttachmentController::class, 'store'])->name('builder-documents.attach');
    Route::delete('cv-sop-builder/documents/{document}/applications/{application}', [BuilderAttachmentController::class, 'destroy'])->name('builder-documents.detach');
});

Route::middleware(['auth', 'verified', 'role:admin'])->group(function () {
    Route::get('admin-dashboard', AdminDashboardController::class)->name('admin-dashboard');

    Route::get('admin-users', [AdminUserController::class, 'index'])->name('admin-users.index');
    Route::get('admin-users/{user}', [AdminUserController::class, 'show'])->name('admin-users.show');
    Route::patch('admin-users/{user}/role', [AdminUserController::class, 'updateRole'])->name('admin-users.role');
    Route::patch('admin-users/{user}/status', [AdminUserController::class, 'updateStatus'])->name('admin-users.status');
    Route::post('admin-users/{user}/verify-email', [AdminUserController::class, 'verifyEmail'])->name('admin-users.verify-email');
    Route::delete('admin-users/{user}', [AdminUserController::class, 'destroy'])->name('admin-users.destroy');

    Route::get('admin-scholarships', [AdminScholarshipController::class, 'index'])->name('admin-scholarships.index');
    Route::get('admin-scholarships/create', [AdminScholarshipController::class, 'create'])->name('admin-scholarships.create');
    Route::post('admin-scholarships', [AdminScholarshipController::class, 'store'])->name('admin-scholarships.store');
    Route::get('admin-scholarships/{scholarship}/edit', [AdminScholarshipController::class, 'edit'])->name('admin-scholarships.edit');
    Route::patch('admin-scholarships/{scholarship}', [AdminScholarshipController::class, 'update'])->name('admin-scholarships.update');
    Route::delete('admin-scholarships/{scholarship}', [AdminScholarshipController::class, 'destroy'])->name('admin-scholarships.destroy');
    Route::post('admin-scholarships/{scholarship}/approve', [AdminScholarshipController::class, 'approve'])->name('admin-scholarships.approve');
    Route::post('admin-scholarships/{scholarship}/reject', [AdminScholarshipController::class, 'reject'])->name('admin-scholarships.reject');
    Route::post('admin-scholarships/{scholarship}/check', [AdminScholarshipController::class, 'check'])->name('admin-scholarships.check');
    Route::post('admin-scholarships/{scholarship}/archive', [AdminScholarshipController::class, 'archive'])->name('admin-scholarships.archive');
    Route::post('admin-scholarships/{scholarship}/feature', [AdminScholarshipController::class, 'toggleFeature'])->name('admin-scholarships.feature');
    Route::post('admin-scholarships/{scholarship}/restore', [AdminScholarshipController::class, 'restore'])->name('admin-scholarships.restore');

    Route::get('admin-mentors', [AdminMentorController::class, 'index'])->name('admin-mentors.index');
    Route::get('admin-mentors/{mentorProfile}', [AdminMentorController::class, 'show'])->name('admin-mentors.show');
    Route::post('admin-mentors/{mentorProfile}/feature', [AdminMentorController::class, 'toggleFeature'])->name('admin-mentors.feature');
    Route::post('admin-mentors/{mentorProfile}/verify', [AdminMentorVerificationController::class, 'verify'])->name('admin-mentors.verify');
    Route::post('admin-mentors/{mentorProfile}/reject', [AdminMentorVerificationController::class, 'reject'])->name('admin-mentors.reject');

    Route::get('admin-applications', [AdminApplicationController::class, 'index'])->name('admin-applications.index');
    Route::get('admin-applications/{application}', [AdminApplicationController::class, 'show'])->name('admin-applications.show');
    Route::patch('admin-applications/{application}/status', [AdminApplicationController::class, 'updateStatus'])->name('admin-applications.status');

    Route::get('admin-moderation', [AdminModerationController::class, 'index'])->name('admin-moderation.index');
    Route::post('admin-moderation/{contentReport}/resolve', [AdminModerationController::class, 'resolve'])->name('admin-moderation.resolve');
    Route::post('admin-moderation/{contentReport}/dismiss', [AdminModerationController::class, 'dismiss'])->name('admin-moderation.dismiss');
    Route::post('admin-moderation/{contentReport}/reopen', [AdminModerationController::class, 'reopen'])->name('admin-moderation.reopen');

    Route::get('admin-reports', [AdminReportController::class, 'index'])->name('admin-reports.index');
    Route::post('admin-reports/export', [AdminReportController::class, 'export'])->name('admin-reports.export');
    Route::get('admin-reports/exports/{reportExport}/download', [AdminReportController::class, 'download'])->name('admin-reports.exports.download');
    Route::post('admin-reports/exports/{reportExport}/retry', [AdminReportController::class, 'retry'])->name('admin-reports.exports.retry');
    Route::delete('admin-reports/exports/{reportExport}', [AdminReportController::class, 'destroy'])->name('admin-reports.exports.destroy');

    Route::get('admin-reference-data', [AdminReferenceDataController::class, 'index'])->name('admin-reference-data.index');
    Route::post('admin-reference-data/{type}', [AdminReferenceDataController::class, 'store'])
        ->whereIn('type', ['countries', 'study-levels', 'fields', 'expertise-tags'])
        ->name('admin-reference-data.store');
    Route::patch('admin-reference-data/{type}/{id}', [AdminReferenceDataController::class, 'update'])
        ->whereIn('type', ['countries', 'study-levels', 'fields', 'expertise-tags'])
        ->whereNumber('id')
        ->name('admin-reference-data.update');
    Route::delete('admin-reference-data/{type}/{id}', [AdminReferenceDataController::class, 'destroy'])
        ->whereIn('type', ['countries', 'study-levels', 'fields', 'expertise-tags'])
        ->whereNumber('id')
        ->name('admin-reference-data.destroy');

    Route::get('admin-content', [AdminContentController::class, 'index'])->name('admin-content.index');
    Route::post('admin-content/{type}', [AdminContentController::class, 'store'])
        ->whereIn('type', ['testimonials', 'impact-stats', 'content-blocks', 'builder-templates'])
        ->name('admin-content.store');
    Route::patch('admin-content/{type}/{id}', [AdminContentController::class, 'update'])
        ->whereIn('type', ['testimonials', 'impact-stats', 'content-blocks', 'builder-templates'])
        ->whereNumber('id')
        ->name('admin-content.update');
    Route::delete('admin-content/{type}/{id}', [AdminContentController::class, 'destroy'])
        ->whereIn('type', ['testimonials', 'impact-stats', 'content-blocks', 'builder-templates'])
        ->whereNumber('id')
        ->name('admin-content.destroy');
    Route::post('admin-content/{type}/{id}/toggle', [AdminContentController::class, 'toggle'])
        ->whereIn('type', ['testimonials', 'impact-stats', 'content-blocks', 'builder-templates'])
        ->whereNumber('id')
        ->name('admin-content.toggle');

    Route::get('admin-activity', [AdminActivityController::class, 'index'])->name('admin-activity.index');

    Route::get('admin-settings', [AdminSettingController::class, 'edit'])->name('admin-settings.edit');
    Route::patch('admin-settings', [AdminSettingController::class, 'update'])->name('admin-settings.update');
});

Route::middleware(['auth', 'verified', 'role:mentor,admin'])->group(function () {
    Route::get('mentor-dashboard', MentorDashboardController::class)->name('mentor-dashboard');
    Route::get('mentor-review-queue', [MentorReviewQueueController::class, 'index'])->name('mentor-review-queue');
    Route::patch('mentor-review-queue/{documentReview}', [MentorReviewQueueController::class, 'update'])->name('mentor-review-queue.update');
    Route::get('mentor-learners', [MentorLearnerController::class, 'index'])->name('mentor-learners');
    Route::get('mentor-learners/{mentorship}', [MentorLearnerController::class, 'show'])->name('mentor-learners.show');
    Route::post('mentor-requests/{mentorship}/accept', [MentorRequestController::class, 'accept'])->name('mentor-requests.accept');
    Route::post('mentor-requests/{mentorship}/decline', [MentorRequestController::class, 'decline'])->name('mentor-requests.decline');
    Route::patch('mentor-learners/{mentorship}', [MentorLearnerController::class, 'update'])->name('mentor-learners.update');
    Route::get('mentor-sessions', [MentorSessionController::class, 'index'])->name('mentor-sessions');
    Route::post('mentor-sessions', [MentorSessionController::class, 'store'])->middleware('throttle:20,1,mentor-sessions.store')->name('mentor-sessions.store');
    Route::patch('mentor-sessions/{session}', [MentorSessionController::class, 'update'])->middleware('throttle:20,1,mentor-sessions.update')->name('mentor-sessions.update');
    Route::get('mentor-impact', MentorImpactController::class)->name('mentor-impact');
    Route::get('mentor-impact/export', [MentorImpactController::class, 'download'])->name('mentor-impact.download');
    Route::get('mentor-messages', [MentorMessageController::class, 'index'])->name('mentor-messages');
    Route::post('mentor-messages', [MentorMessageController::class, 'store'])->name('mentor-messages.store');
    Route::get('mentor-profile', [MentorProfileController::class, 'edit'])->name('mentor-profile.edit');
    Route::patch('mentor-profile', [MentorProfileController::class, 'update'])->name('mentor-profile.update');
    Route::post('mentor-profile/expertise', [MentorProfileController::class, 'storeExpertise'])->name('mentor-profile.expertise.store');
    Route::delete('mentor-profile/expertise/{expertiseTag}', [MentorProfileController::class, 'destroyExpertise'])->name('mentor-profile.expertise.destroy');
    Route::post('mentor-profile/availability', [MentorProfileController::class, 'storeAvailability'])->name('mentor-profile.availability.store');
    Route::patch('mentor-profile/availability/{slot}', [MentorProfileController::class, 'updateAvailability'])->name('mentor-profile.availability.update');
    Route::delete('mentor-profile/availability/{slot}', [MentorProfileController::class, 'destroyAvailability'])->name('mentor-profile.availability.destroy');
});

require __DIR__.'/teams.php';
require __DIR__.'/settings.php';
