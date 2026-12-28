import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, Eye, GraduationCap } from 'lucide-react';

import CompletionCard from '@/layouts/student-profile/completion-card';
import MentorAvailabilitySection from '@/layouts/mentor-profile/availability-section';
import MentorExpertiseSection from '@/layouts/mentor-profile/expertise-section';
import MentorProfileForm from '@/layouts/mentor-profile/profile-form';
import VerificationBanner from '@/layouts/mentor-profile/verification-banner';
import type { MentorOwnProfileProps } from '@/types/domain';
import PageHeader from '@/components/page-header';

export default function MentorProfile({
    profile,
    verification,
    expertise,
    availableExpertise,
    slots,
    options,
    defaultTimezone,
    completion,
    publicUrl,
}: MentorOwnProfileProps) {
    return (
        <>
            <Head title="Mentor profile" />
            <div className="min-h-screen bg-scholarly-blue-white p-4 text-scholarly-navy sm:p-6 lg:p-8">
                <div className="mx-auto max-w-6xl space-y-6">
                    <PageHeader
                        title="Mentor profile"
                        description="Keep your profile clear, human, and easy for the right learners to recognise."
                    >
                        <Link
                            href={publicUrl}
                            className="inline-flex h-11 items-center gap-2 rounded-xl border border-scholarly-border bg-scholarly-surface px-4 text-sm font-bold whitespace-nowrap text-scholarly-navy transition hover:border-scholarly-blue hover:text-scholarly-blue"
                        >
                            <Eye className="size-4" /> Preview public profile
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </PageHeader>

                    <VerificationBanner verification={verification} />

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="space-y-6">
                            <MentorProfileForm
                                profile={profile}
                                options={options}
                            />
                            <MentorExpertiseSection
                                expertise={expertise}
                                availableExpertise={availableExpertise}
                            />
                            <MentorAvailabilitySection
                                slots={slots}
                                weekdays={options.weekdays}
                                defaultTimezone={defaultTimezone}
                            />
                        </div>
                        <aside className="space-y-6">
                            <CompletionCard completion={completion} />
                            <section className="rounded-2xl border border-scholarly-border bg-scholarly-surface p-6">
                                <GraduationCap className="size-5 text-scholarly-blue" />
                                <h2 className="mt-4 text-lg font-bold">
                                    Make a strong first impression
                                </h2>
                                <ul className="mt-3 space-y-2 text-xs leading-5 text-scholarly-slate">
                                    <li>
                                        Lead with the scholarships and study
                                        fields you know best.
                                    </li>
                                    <li>
                                        Keep your headline specific — it is what
                                        learners scan first.
                                    </li>
                                    <li>
                                        Add availability so learners know when
                                        to reach out.
                                    </li>
                                </ul>
                            </section>
                        </aside>
                    </div>
                </div>
            </div>
        </>
    );
}

MentorProfile.layout = () => ({
    breadcrumbs: [{ title: 'Mentor profile', href: '/mentor-profile' }],
});
