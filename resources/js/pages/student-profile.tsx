import { Head, usePage } from '@inertiajs/react';

import { firstNameOf } from '@/lib/format';
import CompletionCard from '@/layouts/student-profile/completion-card';
import EducationSection from '@/layouts/student-profile/education-section';
import ProfileForm from '@/layouts/student-profile/profile-form';
import TestScoresSection from '@/layouts/student-profile/test-scores-section';
import WorkExperienceSection from '@/layouts/student-profile/work-experience-section';
import type { StudentProfileProps } from '@/types/domain';
import type { Auth } from '@/types';
import PageHeader from '@/components/page-header';

export default function StudentProfile() {
    const {
        auth,
        profile,
        educations,
        workExperiences,
        testScores,
        options,
        completion,
    } = usePage<StudentProfileProps & { auth: Auth }>().props;

    const firstName = firstNameOf(auth?.user?.name ?? 'there');

    return (
        <>
            <Head title="My profile" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-6xl space-y-6">
                    <PageHeader
                        title={<>Hi {firstName}, let’s build your story</>}
                        description="Keep your profile current so every application and document pulls from the same source of truth."
                    />

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="space-y-6">
                            <ProfileForm profile={profile} options={options} />
                            <EducationSection educations={educations} />
                            <WorkExperienceSection
                                workExperiences={workExperiences}
                            />
                            <TestScoresSection testScores={testScores} />
                        </div>
                        <aside className="space-y-6">
                            <CompletionCard completion={completion} />
                        </aside>
                    </div>
                </div>
            </div>
        </>
    );
}

StudentProfile.layout = () => ({
    breadcrumbs: [{ title: 'My profile', href: '/profile' }],
});
