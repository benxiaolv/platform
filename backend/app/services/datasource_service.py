import feedparser
import httpx
from typing import Optional
from app.models.datasource import DataSource


class DataSourceService:
    """Service for fetching data from various sources."""

    @staticmethod
    async def fetch_data(datasource: DataSource) -> dict:
        """
        Fetch data from a datasource based on its type.

        Args:
            datasource: DataSource instance

        Returns:
            dict: Fetched data in a standardized format
        """
        if datasource.source_type.lower() == "rss":
            return DataSourceService._fetch_rss(datasource)
        elif datasource.source_type.lower() == "api":
            return await DataSourceService._fetch_api(datasource)
        elif datasource.source_type.lower() == "webhook":
            return DataSourceService._fetch_webhook(datasource)
        elif datasource.source_type.lower() == "manual":
            return DataSourceService._fetch_manual(datasource)
        else:
            raise ValueError(f"Unsupported datasource type: {datasource.source_type}")

    @staticmethod
    def _fetch_rss(datasource: DataSource) -> dict:
        """Fetch data from RSS feed."""
        url = datasource.config.get("url")
        if not url:
            raise ValueError("RSS datasource requires 'url' in config")

        feed = feedparser.parse(url)
        entries = []

        for entry in feed.entries[:10]:  # Limit to 10 most recent
            entries.append({
                "title": entry.get("title", ""),
                "link": entry.get("link", ""),
                "summary": entry.get("summary", ""),
                "published": entry.get("published", ""),
            })

        return {
            "source_type": "rss",
            "feed_title": feed.feed.get("title", ""),
            "entries": entries,
        }

    @staticmethod
    async def _fetch_api(datasource: DataSource) -> dict:
        """Fetch data from API endpoint."""
        url = datasource.config.get("url")
        method = datasource.config.get("method", "GET").upper()
        headers = datasource.config.get("headers", {})
        params = datasource.config.get("params", {})
        body = datasource.config.get("body")

        if not url:
            raise ValueError("API datasource requires 'url' in config")

        async with httpx.AsyncClient() as client:
            if method == "GET":
                response = await client.get(url, headers=headers, params=params, timeout=30.0)
            elif method == "POST":
                response = await client.post(
                    url, headers=headers, json=body, params=params, timeout=30.0
                )
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")

            response.raise_for_status()
            data = response.json() if response.headers.get("content-type") == "application/json" else response.text

            return {
                "source_type": "api",
                "status_code": response.status_code,
                "data": data,
            }

    @staticmethod
    def _fetch_webhook(datasource: DataSource) -> dict:
        """Return stored webhook data."""
        return {
            "source_type": "webhook",
            "data": datasource.config.get("stored_data", {}),
        }

    @staticmethod
    def _fetch_manual(datasource: DataSource) -> dict:
        """Return manually provided data."""
        return {
            "source_type": "manual",
            "data": datasource.config.get("data", {}),
        }
