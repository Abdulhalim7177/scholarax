import type { UrlMethodPair } from '@inertiajs/core';
import { router } from '@inertiajs/react';
import { useState } from 'react';
import TeamInvitationController from '@/actions/App/Http/Controllers/Teams/TeamInvitationController';
import { Button } from '@/components/ui/button';
import type { DashboardInvitation } from '@/types';

/**
 * Team invitations waiting for an answer. Renders nothing when there are none.
 */
export default function PendingInvitations({
    invitations,
}: {
    invitations: DashboardInvitation[];
}) {
    const [processingCode, setProcessingCode] = useState<string | null>(null);

    const respond = (invitation: DashboardInvitation, to: UrlMethodPair) => {
        router.visit(to, {
            preserveScroll: true,
            onStart: () => setProcessingCode(invitation.code),
            onFinish: () => setProcessingCode(null),
        });
    };

    if (invitations.length === 0) {
        return null;
    }

    return (
        <section
            aria-label="Team invitations"
            data-test="pending-invitations"
            className="divide-y divide-scholarly-border rounded-2xl border border-scholarly-border bg-scholarly-surface px-5"
        >
            {invitations.map((invitation) => (
                <div
                    key={invitation.code}
                    data-test="pending-invitation-row"
                    className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                    <p className="text-sm">
                        {invitation.inviterName} invited you to join{' '}
                        <strong className="font-bold">
                            {invitation.team.name}
                        </strong>
                        .
                    </p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            data-test="pending-invitation-decline"
                            disabled={processingCode === invitation.code}
                            onClick={() =>
                                respond(
                                    invitation,
                                    TeamInvitationController.decline(
                                        invitation,
                                    ),
                                )
                            }
                        >
                            Decline
                        </Button>
                        <Button
                            data-test="pending-invitation-accept"
                            disabled={processingCode === invitation.code}
                            onClick={() =>
                                respond(
                                    invitation,
                                    TeamInvitationController.accept(invitation),
                                )
                            }
                        >
                            Accept
                        </Button>
                    </div>
                </div>
            ))}
        </section>
    );
}
