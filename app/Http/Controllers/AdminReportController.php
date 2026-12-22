<?php

namespace App\Http\Controllers;

use App\Enums\ReportExportStatus;
use App\Jobs\GenerateReportExport;
use App\Models\ReportExport;
use App\Support\AdminAudit;
use App\Support\AdminData;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminReportController extends Controller
{
    /**
     * Display platform reports and insight aggregates.
     */
    public function index(): Response
    {
        return Inertia::render('admin-reports', AdminData::reports());
    }

    /**
     * Queue a fresh platform export.
     */
    public function export(Request $request): RedirectResponse
    {
        $export = ReportExport::query()->create([
            'user_id' => $request->user()->id,
            'status' => ReportExportStatus::Pending,
        ]);

        GenerateReportExport::dispatch($export);

        AdminAudit::record(
            $request->user(),
            'report.export_requested',
            __('Requested a platform report export.'),
            $export,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Your report export is being prepared.'),
        ]);

        return back();
    }

    /**
     * Retry a report export.
     */
    public function retry(Request $request, ReportExport $reportExport): RedirectResponse
    {
        Gate::authorize('retry', $reportExport);

        $reportExport->forceFill([
            'status' => ReportExportStatus::Pending,
            'error' => null,
            'completed_at' => null,
        ])->save();

        GenerateReportExport::dispatch($reportExport);

        AdminAudit::record(
            $request->user(),
            'report.export_retried',
            __('Retried the platform report export #:id.', ['id' => $reportExport->id]),
            $reportExport,
        );

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Report export queued again.')]);

        return back();
    }

    /**
     * Delete an export and its stored file.
     */
    public function destroy(Request $request, ReportExport $reportExport): RedirectResponse
    {
        Gate::authorize('delete', $reportExport);

        if ($reportExport->path !== null) {
            Storage::disk('local')->delete($reportExport->path);
        }

        AdminAudit::record(
            $request->user(),
            'report.export_deleted',
            __('Deleted the platform report export #:id.', ['id' => $reportExport->id]),
            $reportExport,
        );

        $reportExport->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Report export deleted.')]);

        return back();
    }

    /**
     * Download a completed export.
     */
    public function download(ReportExport $reportExport): StreamedResponse
    {
        Gate::authorize('download', $reportExport);

        $disk = Storage::disk('local');

        abort_unless($reportExport->path !== null && $disk->exists($reportExport->path), 404);

        return $disk->download($reportExport->path, 'scholarax-platform-report.csv');
    }
}
