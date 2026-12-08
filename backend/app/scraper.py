import ipaddress
import socket
from urllib.parse import urljoin, urlsplit

import httpx
from bs4 import BeautifulSoup

from .models import Exhibitor

MAX_HTML_BYTES = 3_000_000


def validate_public_url(url: str) -> str:
    parts = urlsplit(url)
    if parts.scheme not in {"http", "https"} or not parts.hostname:
        raise ValueError("Please enter a valid web address.")
    if parts.username or parts.password:
        raise ValueError("Usernames and passwords are not supported.")

    host = parts.hostname.rstrip(".").lower()
    if host == "localhost" or host.endswith(".localhost") or host.endswith(".local"):
        raise ValueError("Local addresses are not supported.")

    try:
        address = ipaddress.ip_address(host)
        addresses = [address]
    except ValueError:
        try:
            records = socket.getaddrinfo(host, None)
            addresses = [ipaddress.ip_address(record[4][0]) for record in records]
        except (socket.gaierror, ValueError, OSError) as exc:
            raise ValueError("The website address could not be resolved.") from exc

    if any(not item.is_global for item in addresses):
        raise ValueError("This address is not a public website.")
    return url


async def scrape_directory(url: str) -> list[Exhibitor]:
    validate_public_url(url)
    async with httpx.AsyncClient(
        follow_redirects=False,
        trust_env=False,
        timeout=httpx.Timeout(15.0, connect=8.0),
        headers={"User-Agent": "ExhibitorExporter/1.0"},
    ) as client:
        async with client.stream("GET", url) as response:
            if response.is_redirect:
                raise ValueError("Please paste the final URL instead of a redirect URL.")
            response.raise_for_status()
            content_type = response.headers.get("content-type", "").lower()
            if "html" not in content_type:
                raise ValueError("That address did not return an HTML page.")

            body = bytearray()
            async for chunk in response.aiter_bytes():
                body.extend(chunk)
                if len(body) > MAX_HTML_BYTES:
                    raise ValueError("The page is too large to process.")

    final_url = str(response.url)
    soup = BeautifulSoup(bytes(body).decode(response.encoding or "utf-8", errors="replace"), "lxml")
    source_host = (urlsplit(final_url).hostname or "").lower().removeprefix("www.")
    results: list[Exhibitor] = []
    seen: set[tuple[str, str]] = set()

    for link in soup.select("a[href]"):
        name = " ".join(link.get_text(" ", strip=True).split())
        raw_href = link.get("href", "").strip()
        if not name or len(name) > 150 or not raw_href:
            continue

        website = urljoin(final_url, raw_href)
        parts = urlsplit(website)
        if parts.scheme not in {"http", "https"} or not parts.hostname:
            continue

        website_host = parts.hostname.lower().removeprefix("www.")
        if website_host == source_host:
            continue
        if any(token in website_host for token in ("facebook.com", "instagram.com", "linkedin.com", "x.com", "twitter.com")):
            continue

        key = (name.casefold(), website.casefold())
        if key in seen:
            continue
        seen.add(key)
        results.append(Exhibitor(name=name, website=website))
        if len(results) >= 500:
            break

    return results
