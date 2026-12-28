/**
 * Turn the server's password rules ("minlength: 12; required: digit;") into a
 * sentence people can read before they choose a password.
 */
export function describePasswordRules(rules: string): string {
    const minimum = rules.match(/minlength:\s*(\d+)/)?.[1] ?? '8';
    const has = (kind: string) => rules.includes(`required: ${kind}`);

    const parts = [
        has('upper') && has('lower')
            ? 'upper and lower case letters'
            : has('lower') && 'a letter',
        has('digit') && 'a number',
        has('special') && 'a symbol',
    ].filter((part): part is string => Boolean(part));

    if (parts.length === 0) {
        return `At least ${minimum} characters.`;
    }

    return `At least ${minimum} characters, including ${new Intl.ListFormat('en').format(parts)}.`;
}
