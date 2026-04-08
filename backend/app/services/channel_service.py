import httpx
from app.models.channel import Channel
from app.utils.encryption import decrypt_string


class ChannelService:
    """Service for publishing content to channels."""

    @staticmethod
    async def publish(channel: Channel, content: dict) -> bool:
        """
        Publish content to a channel.

        Args:
            channel: Channel instance
            content: Content dictionary to publish

        Returns:
            bool: True if successful
        """
        if channel.channel_type.lower() == "wechat_mp":
            return await ChannelService._publish_wechat_mp(channel, content)
        elif channel.channel_type.lower() == "wechat_video":
            return await ChannelService._publish_wechat_video(channel, content)
        elif channel.channel_type.lower() == "douyin":
            return await ChannelService._publish_douyin(channel, content)
        elif channel.channel_type.lower() == "xiaohongshu":
            return await ChannelService._publish_xiaohongshu(channel, content)
        elif channel.channel_type.lower() == "custom_webhook":
            return await ChannelService._publish_custom_webhook(channel, content)
        else:
            raise ValueError(f"Unsupported channel type: {channel.channel_type}")

    @staticmethod
    async def test_connection(channel: Channel) -> bool:
        """
        Test if channel credentials are valid.

        Args:
            channel: Channel instance

        Returns:
            bool: True if connection successful
        """
        try:
            if channel.channel_type.lower() == "wechat_mp":
                return await ChannelService._test_wechat_mp(channel)
            elif channel.channel_type.lower() == "custom_webhook":
                return await ChannelService._test_custom_webhook(channel)
            else:
                return True  # Placeholder for other channel types
        except Exception:
            return False

    @staticmethod
    async def _publish_wechat_mp(channel: Channel, content: dict) -> bool:
        """Publish article to WeChat Official Account."""
        access_token = channel.credentials.get("access_token")
        if not access_token:
            raise ValueError("WeChat MP requires 'access_token' in credentials")

        article = {
            "title": content.get("title", ""),
            "author": content.get("author", ""),
            "digest": content.get("digest", ""),
            "show_cover_pic": content.get("show_cover_pic", 1),
            "content": content.get("content", ""),
            "content_source_url": content.get("content_source_url", ""),
        }

        async with httpx.AsyncClient() as client:
            # Draft article
            response = await client.post(
                "https://api.weixin.qq.com/cgi-bin/draft/add",
                params={"access_token": access_token},
                json={"articles": [article]},
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()

            if data.get("errcode") != 0:
                raise ValueError(f"WeChat error: {data.get('errmsg')}")

            media_id = data.get("media_id")
            if not media_id:
                raise ValueError("Failed to create draft article")

            return True

    @staticmethod
    async def _publish_wechat_video(channel: Channel, content: dict) -> bool:
        """Publish video to WeChat Video Account."""
        # Placeholder implementation
        return True

    @staticmethod
    async def _publish_douyin(channel: Channel, content: dict) -> bool:
        """Publish to Douyin/TikTok."""
        # Placeholder implementation
        return True

    @staticmethod
    async def _publish_xiaohongshu(channel: Channel, content: dict) -> bool:
        """Publish to Xiaohongshu."""
        # Placeholder implementation
        return True

    @staticmethod
    async def _publish_custom_webhook(channel: Channel, content: dict) -> bool:
        """Publish to custom webhook."""
        webhook_url = channel.credentials.get("webhook_url")
        if not webhook_url:
            raise ValueError("Custom webhook requires 'webhook_url' in credentials")

        async with httpx.AsyncClient() as client:
            response = await client.post(webhook_url, json=content, timeout=30.0)
            response.raise_for_status()
            return True

    @staticmethod
    async def _test_wechat_mp(channel: Channel) -> bool:
        """Test WeChat MP connection."""
        access_token = channel.credentials.get("access_token")
        if not access_token:
            return False

        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://api.weixin.qq.com/cgi-bin/getcallbackip",
                params={"access_token": access_token},
                timeout=10.0,
            )
            response.raise_for_status()
            data = response.json()
            return data.get("errcode") == 0

    @staticmethod
    async def _test_custom_webhook(channel: Channel) -> bool:
        """Test custom webhook connection."""
        webhook_url = channel.credentials.get("webhook_url")
        if not webhook_url:
            return False

        async with httpx.AsyncClient() as client:
            response = await client.post(
                webhook_url,
                json={"test": True},
                timeout=10.0,
            )
            return response.status_code < 400
