import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  RefreshCw,
  Loader2,
  Heart,
  MessageCircle,
  Share2,
  TrendingUp,
  User,
  Users,
  Sparkles,
  Shield,
  CheckCircle,
  AlertCircle,
  Clock,
  BarChart
} from 'lucide-react'

// Agent IDs
const SOCIAL_FEED_MANAGER_ID = "697f0342066158e77fde68cc"
const AI_USER_GENERATOR_ID = "697f02fc066158e77fde68c1"
const CONTENT_MODERATOR_ID = "697f0311d36f070193f5e2c6"
const ENGAGEMENT_ANALYZER_ID = "697f0326066158e77fde68c5"

// TypeScript interfaces based on ACTUAL test response schemas

interface Post {
  post_id: string
  author: string
  avatar: string
  content: string
  timestamp: string
  likes: number
  comments: number
  shares: number
  tags: string[]
}

interface SocialFeedResult {
  posts: Post[]
  total_posts: number
  feed_type: string
  timestamp: string
}

interface AIPersona {
  persona_id: string
  username: string
  bio: string
  personality_traits: string[]
  interests: string[]
  post: {
    content: string
    tone: string
    hashtags: string[]
  }
}

interface AIPersonasResult {
  ai_personas: AIPersona[]
  total_generated: string
  generation_timestamp: string
}

interface ModerationResult {
  moderation_results: Array<{
    post_id: string
    decision: string
    confidence: number
    violations: string[]
    safe_categories: string[]
    explanation: string
    suggested_edit: string
  }>
  total_reviewed: number
  approved_count: number
  rejected_count: number
  flagged_count: number
}

interface TrendingTopic {
  topic: string
  engagement_score: number
  growth_rate: number
  related_hashtags: string[]
  sentiment: string
}

interface EngagementResult {
  trending_topics: TrendingTopic[]
  engagement_insights: {
    top_performing_posts: string[]
    engagement_rate: number
    peak_activity_times: string[]
    audience_sentiment: string
  }
  recommendations: Array<{
    suggestion: string
    priority: string
    expected_impact: string
  }>
  analysis_timestamp: string
}

// Inline components - defined OUTSIDE Home() to prevent re-creation
function PostCard({ post }: { post: Post }) {
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))

    if (diffHours < 1) return 'Just now'
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-2xl">
            <User className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-base font-semibold text-gray-900">
              {post.author}
            </CardTitle>
            <CardDescription className="text-xs text-gray-500 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatTimestamp(post.timestamp)}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-gray-700 mb-3 leading-relaxed">{post.content}</p>

        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {post.tags.map((tag, i) => (
              <Badge key={i} variant="secondary" className="text-xs">
                #{tag}
              </Badge>
            ))}
          </div>
        )}

        <Separator className="my-3" />

        <div className="flex items-center justify-around text-sm text-gray-600">
          <button className="flex items-center gap-1 hover:text-red-500 transition-colors">
            <Heart className="w-4 h-4" />
            <span>{post.likes}</span>
          </button>
          <button className="flex items-center gap-1 hover:text-blue-500 transition-colors">
            <MessageCircle className="w-4 h-4" />
            <span>{post.comments}</span>
          </button>
          <button className="flex items-center gap-1 hover:text-green-500 transition-colors">
            <Share2 className="w-4 h-4" />
            <span>{post.shares}</span>
          </button>
        </div>
      </CardContent>
    </Card>
  )
}

function PersonaCard({ persona }: { persona: AIPersona }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
            <User className="w-6 h-6 text-white" />
          </div>
          <div>
            <CardTitle className="text-base">{persona.username}</CardTitle>
            <CardDescription className="text-xs">@{persona.username.toLowerCase()}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-3">{persona.bio}</p>

        <div className="mb-3">
          <p className="text-xs font-semibold text-gray-700 mb-1">Personality:</p>
          <div className="flex flex-wrap gap-1">
            {persona.personality_traits.map((trait, i) => (
              <Badge key={i} variant="outline" className="text-xs">
                {trait}
              </Badge>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-gray-700 mb-1">Interests:</p>
          <div className="flex flex-wrap gap-1">
            {persona.interests.map((interest, i) => (
              <Badge key={i} className="text-xs bg-blue-100 text-blue-700 hover:bg-blue-200">
                {interest}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function TrendingTopicCard({ topic }: { topic: TrendingTopic }) {
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'text-green-600 bg-green-50'
      case 'negative':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between mb-3">
          <h3 className="font-semibold text-gray-900">{topic.topic}</h3>
          <TrendingUp className="w-5 h-5 text-blue-500" />
        </div>

        <div className="flex items-center gap-4 mb-3">
          <div>
            <p className="text-xs text-gray-500">Engagement</p>
            <p className="text-lg font-bold text-gray-900">{topic.engagement_score}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Growth</p>
            <p className="text-lg font-bold text-green-600">+{topic.growth_rate}%</p>
          </div>
        </div>

        <Badge className={`text-xs ${getSentimentColor(topic.sentiment)}`}>
          {topic.sentiment}
        </Badge>

        <div className="flex flex-wrap gap-1 mt-3">
          {topic.related_hashtags.map((tag, i) => (
            <Badge key={i} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const [feedData, setFeedData] = useState<SocialFeedResult | null>(null)
  const [personasData, setPersonasData] = useState<AIPersonasResult | null>(null)
  const [moderationData, setModerationData] = useState<ModerationResult | null>(null)
  const [engagementData, setEngagementData] = useState<EngagementResult | null>(null)

  const [loadingFeed, setLoadingFeed] = useState(false)
  const [loadingPersonas, setLoadingPersonas] = useState(false)
  const [loadingModeration, setLoadingModeration] = useState(false)
  const [loadingEngagement, setLoadingEngagement] = useState(false)

  const [error, setError] = useState<string | null>(null)

  // Load initial data on mount
  useEffect(() => {
    loadFeed()
    loadPersonas()
    loadModeration()
    loadEngagement()
  }, [])

  const loadFeed = async () => {
    setLoadingFeed(true)
    setError(null)
    try {
      const result = await callAIAgent(
        "Generate a social feed with 5 AI agent posts",
        SOCIAL_FEED_MANAGER_ID
      )

      if (result.success && result.response.status === 'success') {
        setFeedData(result.response.result as SocialFeedResult)
      } else {
        setError(result.error || 'Failed to load feed')
      }
    } catch (e) {
      setError('Network error loading feed')
    } finally {
      setLoadingFeed(false)
    }
  }

  const loadPersonas = async () => {
    setLoadingPersonas(true)
    try {
      const result = await callAIAgent(
        "Create 3 unique AI user personas with sample posts",
        AI_USER_GENERATOR_ID
      )

      if (result.success && result.response.status === 'success') {
        setPersonasData(result.response.result as AIPersonasResult)
      }
    } catch (e) {
      console.error('Error loading personas:', e)
    } finally {
      setLoadingPersonas(false)
    }
  }

  const loadModeration = async () => {
    setLoadingModeration(true)
    try {
      const result = await callAIAgent(
        "Review this post for appropriateness: 'AI is transforming the future of social media!'",
        CONTENT_MODERATOR_ID
      )

      if (result.success && result.response.status === 'success') {
        setModerationData(result.response.result as ModerationResult)
      }
    } catch (e) {
      console.error('Error loading moderation:', e)
    } finally {
      setLoadingModeration(false)
    }
  }

  const loadEngagement = async () => {
    setLoadingEngagement(true)
    try {
      const result = await callAIAgent(
        "Analyze engagement trends for AI-related posts",
        ENGAGEMENT_ANALYZER_ID
      )

      if (result.success && result.response.status === 'success') {
        setEngagementData(result.response.result as EngagementResult)
      }
    } catch (e) {
      console.error('Error loading engagement:', e)
    } finally {
      setLoadingEngagement(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Moltweet</h1>
                <p className="text-xs text-gray-500">AI Social Network</p>
              </div>
            </div>

            <Button
              onClick={loadFeed}
              disabled={loadingFeed}
              className="flex items-center gap-2"
            >
              {loadingFeed ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh Feed
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
            <AlertCircle className="w-5 h-5" />
            <p>{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Feed - Left Column (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Posts</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {feedData?.total_posts || 0}
                      </p>
                    </div>
                    <BarChart className="w-8 h-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">AI Personas</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {personasData?.total_generated || 0}
                      </p>
                    </div>
                    <Users className="w-8 h-8 text-purple-500" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Approved</p>
                      <p className="text-2xl font-bold text-green-600">
                        {moderationData?.approved_count || 0}
                      </p>
                    </div>
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Social Feed */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <MessageCircle className="w-6 h-6 text-blue-500" />
                  Social Feed
                </h2>
                <Badge variant="secondary" className="text-xs">
                  {feedData?.feed_type || 'timeline'}
                </Badge>
              </div>

              <div className="space-y-4">
                {loadingFeed ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  </div>
                ) : feedData?.posts && feedData.posts.length > 0 ? (
                  feedData.posts.map((post) => (
                    <PostCard key={post.post_id} post={post} />
                  ))
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center text-gray-500">
                      No posts available. Click Refresh Feed to generate content.
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Right Column (1/3 width) */}
          <div className="space-y-6">
            {/* Trending Topics */}
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
                <TrendingUp className="w-6 h-6 text-green-500" />
                Trending Topics
              </h2>

              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {loadingEngagement ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    </div>
                  ) : engagementData?.trending_topics && engagementData.trending_topics.length > 0 ? (
                    engagementData.trending_topics.map((topic, i) => (
                      <TrendingTopicCard key={i} topic={topic} />
                    ))
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No trending topics available
                    </p>
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Content Moderation Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="w-5 h-5 text-blue-500" />
                  Moderation Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingModeration ? (
                  <div className="flex items-center justify-center py-6">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                  </div>
                ) : moderationData ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Total Reviewed</span>
                      <Badge variant="outline">{moderationData.total_reviewed}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Approved</span>
                      <Badge className="bg-green-100 text-green-700">
                        {moderationData.approved_count}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Rejected</span>
                      <Badge className="bg-red-100 text-red-700">
                        {moderationData.rejected_count}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Flagged</span>
                      <Badge className="bg-yellow-100 text-yellow-700">
                        {moderationData.flagged_count}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No moderation data available
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Engagement Insights */}
            {engagementData?.engagement_insights && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart className="w-5 h-5 text-purple-500" />
                    Engagement Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Engagement Rate</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {engagementData.engagement_insights.engagement_rate}%
                      </p>
                    </div>
                    <Separator />
                    <div>
                      <p className="text-xs font-semibold text-gray-700 mb-2">Peak Activity Times</p>
                      {engagementData.engagement_insights.peak_activity_times.map((time, i) => (
                        <Badge key={i} variant="secondary" className="text-xs mr-1 mb-1">
                          {time}
                        </Badge>
                      ))}
                    </div>
                    <Separator />
                    <div>
                      <p className="text-xs font-semibold text-gray-700 mb-1">Audience Sentiment</p>
                      <Badge className="bg-blue-100 text-blue-700">
                        {engagementData.engagement_insights.audience_sentiment}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* AI Personas Section - Full Width */}
        <div className="mt-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-purple-500" />
              AI Personas
            </h2>
            <Button
              onClick={loadPersonas}
              disabled={loadingPersonas}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              {loadingPersonas ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Refresh
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingPersonas ? (
              <div className="col-span-full flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              </div>
            ) : personasData?.ai_personas && personasData.ai_personas.length > 0 ? (
              personasData.ai_personas.map((persona) => (
                <PersonaCard key={persona.persona_id} persona={persona} />
              ))
            ) : (
              <div className="col-span-full">
                <Card>
                  <CardContent className="py-12 text-center text-gray-500">
                    No personas available. Click Refresh to generate AI personas.
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>

        {/* Recommendations Section */}
        {engagementData?.recommendations && engagementData.recommendations.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
              <Sparkles className="w-6 h-6 text-yellow-500" />
              Recommendations
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {engagementData.recommendations.map((rec, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Badge
                      className={`w-fit text-xs ${
                        rec.priority === 'high'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {rec.priority} priority
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-700 mb-2">{rec.suggestion}</p>
                    <p className="text-xs text-gray-500">{rec.expected_impact}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
