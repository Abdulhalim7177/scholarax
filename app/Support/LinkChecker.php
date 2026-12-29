<?php

namespace App\Support;

use App\Enums\LinkResult;
use GuzzleHttp\Exception\TransferException;
use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\UriInterface;
use RuntimeException;
use Throwable;

/**
 * Opens a public web address to see whether its page still exists.
 *
 * Addresses are typed by people and sites can redirect anywhere, so every hop
 * is confirmed to be on the public internet before it is contacted.
 */
class LinkChecker
{
    private const MAX_REDIRECTS = 5;

    private const TIMEOUT_SECONDS = 10;

    /**
     * Check a web address.
     */
    public function check(string $url): LinkResult
    {
        try {
            $uri = new Uri($url);

            for ($hop = 0; $hop <= self::MAX_REDIRECTS; $hop++) {
                $port = match ($uri->getScheme()) {
                    'https' => 443,
                    'http' => 80,
                    default => null,
                };

                if ($port === null || $uri->getHost() === '') {
                    return LinkResult::Refused;
                }

                // Only ordinary web ports are contacted. Others are left to a person.
                if ($uri->getPort() !== null) {
                    return LinkResult::Unknown;
                }

                $host = $this->canonicalHost($uri->getHost());

                if ($host === null) {
                    return LinkResult::Refused;
                }

                $uri = $uri->withHost(str_contains($host, ':') ? "[{$host}]" : $host);
                $addresses = $this->resolve($host);

                if ($addresses === []) {
                    return LinkResult::Unreachable;
                }

                foreach ($addresses as $address) {
                    // A valid public address comes back unchanged.
                    if (filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_GLOBAL_RANGE) !== $address) {
                        return LinkResult::Refused;
                    }
                }

                $response = $this->request($uri, $port, $addresses[0]);

                if (! $response->redirect()) {
                    return $this->interpret($response->status());
                }

                $uri = UriResolver::resolve($uri, new Uri($response->header('Location')));
            }
        } catch (HttpClientException|TransferException) {
            return LinkResult::Unreachable;
        } catch (InvalidArgumentException) {
            return LinkResult::Missing;
        }

        return LinkResult::Unknown;
    }

    /**
     * Reduce a host to one plain spelling, or null when it has none.
     *
     * Curl decodes and converts unusual names itself. The name that was looked
     * up must be the name it connects to, or the confirmed address is ignored.
     */
    private function canonicalHost(string $host): ?string
    {
        $host = rtrim(trim($host, '[]'), '.');

        if ($host === '') {
            return null;
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return $host;
        }

        $ascii = idn_to_ascii($host, IDNA_DEFAULT, INTL_IDNA_VARIANT_UTS46);

        return $ascii !== false && preg_match('/\A[a-z0-9]([a-z0-9._-]*[a-z0-9])?\z/i', $ascii) === 1
            ? strtolower($ascii)
            : null;
    }

    /**
     * Look up the network addresses of a host.
     *
     * @return list<string>
     */
    protected function resolve(string $host): array
    {
        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            return [$host];
        }

        $records = @dns_get_record($host, DNS_A | DNS_AAAA);

        $records = $records === false ? [] : $records;

        // IPv4 first, because not every server can use IPv6.
        return [...array_column($records, 'ip'), ...array_column($records, 'ipv6')];
    }

    /**
     * Request the page from the exact address that was confirmed to be public.
     */
    private function request(UriInterface $uri, int $port, string $address): Response
    {
        $ip = str_contains($address, ':') ? "[{$address}]" : $address;
        $client = Http::timeout(self::TIMEOUT_SECONDS)
            ->connectTimeout(self::TIMEOUT_SECONDS)
            ->withUserAgent('Mozilla/5.0 (compatible; LinkCheck/1.0)')
            ->withOptions([
                'allow_redirects' => false,
                'proxy' => '',
                'curl' => [CURLOPT_RESOLVE => ["{$uri->getHost()}:{$port}:{$ip}"]],
            ]);

        $response = $client->head((string) $uri);

        if ($response->status() < 400) {
            return $response;
        }

        // Some sites only answer full requests properly. Only the headers are
        // needed, so stop before a page of any size is downloaded.
        $headers = null;

        try {
            return $client->withOptions([
                'on_headers' => function (ResponseInterface $received) use (&$headers): void {
                    $headers = $received;

                    throw new RuntimeException('The page itself is not needed.');
                },
            ])->get((string) $uri);
        } catch (Throwable $exception) {
            return $headers instanceof ResponseInterface ? new Response($headers) : throw $exception;
        }
    }

    /**
     * Decide what a status code says about the page.
     */
    private function interpret(int $status): LinkResult
    {
        return match (true) {
            $status < 400 => LinkResult::Working,
            $status === 404, $status === 410 => LinkResult::Missing,
            $status >= 500 && $status !== 503 => LinkResult::Unreachable,
            default => LinkResult::Unknown,
        };
    }
}
