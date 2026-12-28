<?php

namespace App\Support;

final class Csv
{
    /**
     * Build a CSV document from rows of scalar values.
     *
     * @param  iterable<int, array<int, bool|float|int|string|null>>  $rows
     */
    public static function build(iterable $rows): string
    {
        $handle = fopen('php://temp', 'r+');
        assert($handle !== false);

        foreach ($rows as $row) {
            fputcsv($handle, array_map(self::cell(...), $row), escape: '');
        }

        rewind($handle);
        $csv = (string) stream_get_contents($handle);
        fclose($handle);

        return $csv;
    }

    /**
     * Prevent spreadsheet applications from evaluating user text as a formula.
     */
    private static function cell(bool|float|int|string|null $value): bool|float|int|string|null
    {
        if (! is_string($value) || is_numeric($value)) {
            return $value;
        }

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
