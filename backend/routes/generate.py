import os
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
import anthropic

generate_bp = Blueprint("generate", __name__, url_prefix="/api/generate")

PLATFORM_GUIDES = {
    "facebook": "Facebook post (engaging, 1-3 paragraphs, can use emojis, 63,206 char limit)",
    "rednote": "Xiaohongshu/RedNote post (lifestyle, aesthetics-focused, use emojis, Chinese-friendly, with hashtags)",
    "reddit": "Reddit post (informative, community-focused, no excessive emojis, Markdown-friendly)",
    "twitter": "Twitter/X post (concise, punchy, under 280 characters, use hashtags sparingly)",
    "linkedin": "LinkedIn post (professional, thought leadership, 1-3 paragraphs, industry insights)",
}


def get_client():
    api_key = os.getenv("ANTHROPIC_API_KEY", "")
    if not api_key or api_key.startswith("your-"):
        return None
    return anthropic.Anthropic(api_key=api_key)


@generate_bp.route("/content", methods=["POST"])
@jwt_required()
def generate_content():
    data = request.get_json() or {}
    topic = data.get("topic", "")
    platforms = data.get("platforms", ["twitter"])
    tone = data.get("tone", "professional")
    additional_context = data.get("additional_context", "")
    include_hashtags = data.get("include_hashtags", True)
    language = data.get("language", "English")

    if not topic:
        return jsonify({"error": "Topic is required"}), 400

    client = get_client()
    if not client:
        # Return mock content if no API key
        return jsonify(
            {
                "generated": {
                    p: _mock_content(topic, p)
                    for p in platforms
                },
                "note": "Using mock content (configure ANTHROPIC_API_KEY for AI generation)",
            }
        )

    results = {}
    for platform in platforms:
        guide = PLATFORM_GUIDES.get(platform, "social media post")
        prompt = f"""Create a {guide} about: {topic}

Tone: {tone}
Language: {language}
{f'Additional context: {additional_context}' if additional_context else ''}
{'Include relevant hashtags.' if include_hashtags else 'Do not include hashtags.'}

Write ONLY the post content, no explanations or meta-commentary."""

        try:
            message = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY")).messages.create(
                model="claude-sonnet-4-5",
                max_tokens=1024,
                messages=[{"role": "user", "content": prompt}],
            )
            results[platform] = message.content[0].text
        except Exception as e:
            results[platform] = f"Error generating content: {str(e)}"

    return jsonify({"generated": results})


@generate_bp.route("/hashtags", methods=["POST"])
@jwt_required()
def generate_hashtags():
    data = request.get_json() or {}
    content = data.get("content", "")
    platform = data.get("platform", "twitter")
    count = data.get("count", 10)

    if not content:
        return jsonify({"error": "Content is required"}), 400

    client = get_client()
    if not client:
        return jsonify(
            {
                "hashtags": ["#content", "#socialmedia", "#marketing", "#digital", "#brand"],
                "note": "Mock hashtags (configure ANTHROPIC_API_KEY for AI generation)",
            }
        )

    try:
        message = client.messages.create(
            model="claude-sonnet-4-5",
            max_tokens=256,
            messages=[
                {
                    "role": "user",
                    "content": f"""Generate {count} relevant hashtags for this {platform} post:

{content}

Return ONLY the hashtags, one per line, with # prefix. No explanations.""",
                }
            ],
        )
        hashtags = [
            line.strip()
            for line in message.content[0].text.strip().split("\n")
            if line.strip().startswith("#")
        ]
        return jsonify({"hashtags": hashtags[:count]})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@generate_bp.route("/improve", methods=["POST"])
@jwt_required()
def improve_content():
    data = request.get_json() or {}
    content = data.get("content", "")
    platform = data.get("platform", "twitter")
    instruction = data.get("instruction", "improve this post")

    if not content:
        return jsonify({"error": "Content is required"}), 400

    client = get_client()
    if not client:
        return jsonify(
            {
                "improved": content + " [AI improvement requires ANTHROPIC_API_KEY]",
                "note": "Configure ANTHROPIC_API_KEY for AI improvements",
            }
        )

    guide = PLATFORM_GUIDES.get(platform, "social media post")
    try:
        message = client.messages.create(
            model="claude-sonnet-4-5",
            max_tokens=1024,
            messages=[
                {
                    "role": "user",
                    "content": f"""Improve this {guide}:

{content}

Instruction: {instruction}

Return ONLY the improved post content.""",
                }
            ],
        )
        return jsonify({"improved": message.content[0].text})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


def _mock_content(topic, platform):
    templates = {
        "twitter": f"🚀 Exciting news about {topic}! This is changing the game in ways we never expected. What do you think? #trending #innovation",
        "facebook": f"Hey everyone! 👋\n\nWe wanted to share something exciting about {topic}.\n\nThis has been an incredible journey and we can't wait to share more with you. Stay tuned for updates!\n\nLet us know your thoughts in the comments below! 💬",
        "linkedin": f"I've been thinking deeply about {topic} lately, and here's what I've learned:\n\nThe landscape is shifting rapidly. Organizations that adapt early will have a significant competitive advantage.\n\nKey insights:\n• The fundamentals still matter\n• Innovation drives growth\n• Community builds trust\n\nWhat's your perspective on this? I'd love to hear from industry peers. 💼",
        "reddit": f"**Discussion: {topic}**\n\nI wanted to start a conversation about {topic} because I think it's an important topic for our community.\n\nSome points to consider:\n\n1. The current state of things\n2. What's changing\n3. What this means for us\n\nWhat are your thoughts? Have you had any personal experience with this?",
        "rednote": f"✨ {topic} 种草指南 ✨\n\n最近发现了一个超棒的东西想跟大家分享！\n\n💕 使用体验\n真的太好用了，强烈推荐！\n\n🌟 关键亮点\n• 效果显著\n• 使用方便\n• 性价比高\n\n#好物分享 #生活方式 #{topic.replace(' ', '')}",
    }
    return templates.get(platform, f"Interesting post about {topic} on {platform}!")
