import { Link } from '@inertiajs/react';
import { Clock3, MessageCircle, Star } from 'lucide-react';

import type { MentorSummary } from '@/types/domain';

type MentorCardProps = {
    mentor: MentorSummary;
};

const accentClasses = {
    blue: 'bg-scholarly-blue-soft text-scholarly-blue',
    teal: 'bg-scholarly-teal-soft text-scholarly-teal-dark',
    coral: 'bg-scholarly-coral-soft text-scholarly-coral-dark',
    gold: 'bg-scholarly-gold-soft text-scholarly-gold-dark',
};

export default function MentorCard({ mentor }: MentorCardProps) {
    const initials = mentor.name
        .split(' ')
        .map((part) => part[0])
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <article
            className={`relative flex h-full flex-col rounded-2xl border bg-scholarly-surface p-5 shadow-sm transition ${mentor.featured ? 'border-scholarly-blue' : 'border-scholarly-border hover:border-scholarly-border-strong'}`}
        >
            <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                    {mentor.avatarUrl ? (
                        <img
                            src={mentor.avatarUrl}
                            alt={mentor.name}
                            className="size-16 rounded-2xl object-cover"
                        />
                    ) : (
                        <div className="flex size-16 items-center justify-center rounded-2xl bg-scholarly-blue-soft text-lg font-bold text-scholarly-blue">
                            {initials}
                        </div>
                    )}
                    <span
                        className={`absolute -right-1 -bottom-1 size-4 rounded-full border-2 border-scholarly-surface ${mentor.availability === 'available' ? 'bg-scholarly-teal' : 'bg-scholarly-gold'}`}
                    />
                </div>
                <div className="min-w-0 flex-1">
                    {mentor.featured && (
                        <p className="mb-0.5 text-xs font-semibold text-scholarly-blue">
                            Recommended match
                        </p>
                    )}
                    <h2 className="text-base font-bold text-scholarly-navy">
                        {mentor.name}
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-scholarly-slate">
                        {mentor.role ?? mentor.headline ?? 'Mentor'}
                    </p>
                    <p className="text-xs text-scholarly-slate-light">
                        {mentor.organization ?? mentor.country}
                    </p>
                </div>
            </div>
            <div className="mt-5 flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-scholarly-navy">
                    <Star className="size-3.5 fill-scholarly-gold text-scholarly-gold" />{' '}
                    {mentor.rating}{' '}
                    <span className="font-normal text-scholarly-slate">
                        ({mentor.reviews})
                    </span>
                </span>
                <span className="text-scholarly-slate">
                    {mentor.sessions} sessions
                </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
                {mentor.expertise.map((item) => (
                    <span
                        key={item}
                        className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${accentClasses[mentor.accent]}`}
                    >
                        {item}
                    </span>
                ))}
            </div>
            <div className="mt-auto pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-scholarly-border-soft pt-4">
                    <div className="flex items-center gap-2 text-xs text-scholarly-slate">
                        <Clock3 className="size-3.5 text-scholarly-blue" />{' '}
                        {mentor.responseTime}
                    </div>
                    <p
                        className={`text-xs font-bold ${mentor.availability === 'available' ? 'text-scholarly-teal-dark' : 'text-scholarly-gold-dark'}`}
                    >
                        {mentor.availabilityLabel}
                    </p>
                </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                    href={`/mentors/${mentor.id}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-scholarly-border px-3 text-xs font-bold whitespace-nowrap text-scholarly-navy transition hover:border-scholarly-blue hover:text-scholarly-blue"
                >
                    View profile
                </Link>
                <Link
                    href={`/mentors/${mentor.id}#mentorship`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-scholarly-blue px-3 text-xs font-bold whitespace-nowrap text-white transition hover:bg-scholarly-blue-dark"
                >
                    Message <MessageCircle className="size-3.5" />
                </Link>
            </div>
        </article>
    );
}
