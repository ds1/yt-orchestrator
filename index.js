// YT-Orchestrator MCP Server
// Coordinates the YouTube SEO optimization workflow across all agents

const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');

class YTOrchestrator {
  constructor() {
    this.name = 'YT-Orchestrator';
    this.version = '1.0.0';
    this.capabilities = ['youtube', 'orchestration', 'workflow', 'chain'];
    this.port = process.env.PORT || 3000;

    // Use production URLs when deployed, localhost for development
    const isProduction = process.env.REPLIT_ENVIRONMENT === 'production' || process.env.USE_PRODUCTION_AGENTS === 'true';
    const baseUrl = isProduction ? 'wss://' : 'ws://localhost:';
    const suffix = isProduction ? '.replit.app' : '';

    // Agent configuration with URLs
    this.agents = {
      'yt-keyword-brainstormer': {
        url: process.env.YT_KEYWORD_BRAINSTORMER_URL || (isProduction ? `${baseUrl}yt-keyword-brainstormer${suffix}` : `${baseUrl}3001`),
        tool: 'brainstormKeywords',
        description: 'Generate keyword ideas from video concept',
        required: true
      },
      'yt-keyword-analyzer': {
        url: process.env.YT_KEYWORD_ANALYZER_URL || (isProduction ? `${baseUrl}yt-keyword-analyzer${suffix}` : `${baseUrl}3002`),
        tool: 'analyzeKeywords',
        description: 'Analyze keywords for competition and opportunity',
        required: true
      },
      'yt-title-generator': {
        url: process.env.YT_TITLE_GENERATOR_URL || (isProduction ? `${baseUrl}yt-title-generator${suffix}` : `${baseUrl}3003`),
        tool: 'generateTitles',
        description: 'Generate SEO-optimized titles',
        required: true
      },
      'yt-description-writer': {
        url: process.env.YT_DESCRIPTION_WRITER_URL || (isProduction ? `${baseUrl}yt-description-writer${suffix}` : `${baseUrl}3004`),
        tool: 'writeDescription',
        description: 'Write SEO-optimized description',
        required: true
      },
      'yt-tag-generator': {
        url: process.env.YT_TAG_GENERATOR_URL || (isProduction ? `${baseUrl}yt-tag-generator${suffix}` : `${baseUrl}3005`),
        tool: 'generateTags',
        description: 'Generate optimized tags',
        required: true
      },
      'yt-hashtag-creator': {
        url: process.env.YT_HASHTAG_CREATOR_URL || (isProduction ? `${baseUrl}yt-hashtag-creator${suffix}` : `${baseUrl}3006`),
        tool: 'createHashtags',
        description: 'Create trending hashtags',
        required: false
      },
      'yt-script-optimizer': {
        url: process.env.YT_SCRIPT_OPTIMIZER_URL || (isProduction ? `${baseUrl}yt-script-optimizer${suffix}` : `${baseUrl}3007`),
        tool: 'optimizeScript',
        description: 'Optimize video script for SEO',
        required: false
      },
      'yt-metadata-validator': {
        url: process.env.YT_METADATA_VALIDATOR_URL || (isProduction ? `${baseUrl}yt-metadata-validator${suffix}` : `${baseUrl}3008`),
        tool: 'validateMetadata',
        description: 'Validate all metadata against best practices',
        required: true
      },
      'yt-refinement-agent': {
        url: process.env.YT_REFINEMENT_AGENT_URL || (isProduction ? `${baseUrl}yt-refinement-agent${suffix}` : `${baseUrl}3009`),
        tool: 'refineMetadata',
        description: 'Refine metadata based on validation',
        required: false
      }
    };

    // Mode: 'live' connects to real agents, 'simulation' uses local simulation
    this.mode = process.env.ORCHESTRATOR_MODE || 'simulation';

    // Workflow stages
    this.workflowStages = [
      { name: 'keyword-generation', agents: ['yt-keyword-brainstormer'] },
      { name: 'keyword-analysis', agents: ['yt-keyword-analyzer'] },
      { name: 'content-generation', agents: ['yt-title-generator', 'yt-description-writer', 'yt-tag-generator', 'yt-hashtag-creator'] },
      { name: 'script-optimization', agents: ['yt-script-optimizer'] },
      { name: 'validation', agents: ['yt-metadata-validator'] },
      { name: 'refinement', agents: ['yt-refinement-agent'] }
    ];
  }

  start() {
    const wss = new WebSocket.Server({ port: this.port });

    wss.on('connection', (ws) => {
      console.log(`[${new Date().toISOString()}] Client connected`);

      ws.on('message', async (message) => {
        try {
          const request = JSON.parse(message.toString());
          console.log(`[${new Date().toISOString()}] Received:`, request.method);

          const response = await this.handleRequest(request);
          ws.send(JSON.stringify(response));
        } catch (error) {
          console.error('Error processing message:', error);
          ws.send(JSON.stringify({
            jsonrpc: '2.0',
            error: { code: -32700, message: 'Parse error' },
            id: null
          }));
        }
      });

      ws.on('close', () => {
        console.log(`[${new Date().toISOString()}] Client disconnected`);
      });
    });

    console.log(`🚀 ${this.name} MCP server running on port ${this.port}`);
    console.log(`📋 Mode: ${this.mode.toUpperCase()}`);

    if (process.env.REPLIT_ENVIRONMENT === 'production') {
      console.log(`📡 Published WebSocket URL: wss://yt-orchestrator-agt.replit.app`);
    } else {
      console.log(`📡 Dev WebSocket URL: ws://localhost:${this.port}`);
    }

    // Log agent configuration
    console.log(`\n🔗 Agent URLs:`);
    for (const [name, config] of Object.entries(this.agents)) {
      console.log(`   ${name}: ${config.url}`);
    }
    console.log('');
  }

  async handleRequest(request) {
    const { method, params, id } = request;

    switch(method) {
      case 'ping':
        return this.handlePing(id);

      case 'tools/list':
        return this.handleToolsList(id);

      case 'tools/call':
        return await this.handleToolCall(params, id);

      default:
        return {
          jsonrpc: '2.0',
          error: { code: -32601, message: `Method not found: ${method}` },
          id
        };
    }
  }

  handlePing(id) {
    return {
      jsonrpc: '2.0',
      result: {
        status: 'ok',
        agent: this.name,
        version: this.version,
        timestamp: new Date().toISOString()
      },
      id
    };
  }

  handleToolsList(id) {
    return {
      jsonrpc: '2.0',
      result: {
        tools: [
          {
            name: 'runFullOptimization',
            description: 'Run the complete YouTube SEO optimization workflow',
            inputSchema: {
              type: 'object',
              properties: {
                concept: {
                  type: 'string',
                  description: 'The video concept/topic'
                },
                targetAudience: {
                  type: 'string',
                  description: 'Target audience for the video'
                },
                contentStyle: {
                  type: 'string',
                  enum: ['tutorial', 'review', 'vlog', 'educational', 'entertainment'],
                  description: 'Style of content'
                },
                niche: {
                  type: 'string',
                  description: 'Content niche (tech, gaming, lifestyle, etc.)'
                },
                script: {
                  type: 'string',
                  description: 'Video script (optional - for script optimization)'
                },
                channelName: {
                  type: 'string',
                  description: 'Channel name for branded tags'
                },
                skipStages: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Stages to skip in the workflow'
                },
                maxRefinementIterations: {
                  type: 'number',
                  default: 2,
                  description: 'Maximum refinement iterations'
                }
              },
              required: ['concept']
            }
          },
          {
            name: 'getWorkflowStatus',
            description: 'Get the status of a running workflow',
            inputSchema: {
              type: 'object',
              properties: {
                workflowId: {
                  type: 'string',
                  description: 'The workflow ID to check'
                }
              },
              required: ['workflowId']
            }
          },
          {
            name: 'listAgents',
            description: 'List all available agents in the chain',
            inputSchema: {
              type: 'object',
              properties: {}
            }
          }
        ]
      },
      id
    };
  }

  async handleToolCall(params, id) {
    const { name, arguments: args } = params;

    try {
      let result;

      switch(name) {
        case 'runFullOptimization':
          result = await this.runFullOptimization(args);
          break;
        case 'getWorkflowStatus':
          result = this.getWorkflowStatus(args);
          break;
        case 'listAgents':
          result = this.listAgents();
          break;
        default:
          return {
            jsonrpc: '2.0',
            error: { code: -32602, message: `Unknown tool: ${name}` },
            id
          };
      }

      return {
        jsonrpc: '2.0',
        result: { content: result },
        id
      };
    } catch (error) {
      return {
        jsonrpc: '2.0',
        error: { code: -32603, message: error.message },
        id
      };
    }
  }

  async runFullOptimization({
    concept,
    targetAudience = 'general',
    contentStyle = 'tutorial',
    niche = 'general',
    script = '',
    channelName = '',
    skipStages = [],
    maxRefinementIterations = 2
  }) {
    if (!concept) {
      throw new Error('Concept is required');
    }

    const workflowId = uuidv4();
    const startTime = Date.now();

    console.log(`Starting full optimization workflow: ${workflowId}`);
    console.log(`Concept: "${concept}"`);

    const workflowResult = {
      workflowId,
      concept,
      targetAudience,
      contentStyle,
      niche,
      startedAt: new Date().toISOString(),
      stages: [],
      finalOutput: null,
      status: 'running'
    };

    try {
      // Stage 1: Keyword Generation
      if (!skipStages.includes('keyword-generation')) {
        console.log('Stage 1: Generating keywords...');
        const keywordResult = await this.callAgent('yt-keyword-brainstormer', {
          concept,
          targetAudience,
          contentStyle,
          depth: 'comprehensive'
        });
        workflowResult.stages.push({
          name: 'keyword-generation',
          agent: 'yt-keyword-brainstormer',
          status: 'completed',
          output: keywordResult
        });
      }

      // Stage 2: Keyword Analysis
      if (!skipStages.includes('keyword-analysis')) {
        console.log('Stage 2: Analyzing keywords...');
        const keywords = workflowResult.stages.find(s => s.name === 'keyword-generation')?.output?.keywords || [];
        const analysisResult = await this.callAgent('yt-keyword-analyzer', {
          keywords,
          concept,
          targetAudience,
          niche
        });
        workflowResult.stages.push({
          name: 'keyword-analysis',
          agent: 'yt-keyword-analyzer',
          status: 'completed',
          output: analysisResult
        });
      }

      // Stage 3: Content Generation (parallel)
      if (!skipStages.includes('content-generation')) {
        console.log('Stage 3: Generating content...');

        const analyzedKeywords = workflowResult.stages.find(s => s.name === 'keyword-analysis')?.output;

        // Generate title
        const titleResult = await this.callAgent('yt-title-generator', {
          concept,
          keywords: analyzedKeywords,
          contentStyle,
          targetAudience,
          count: 5
        });

        // Generate description
        const descriptionResult = await this.callAgent('yt-description-writer', {
          title: titleResult?.bestTitle?.title || concept,
          concept,
          keywords: analyzedKeywords,
          contentStyle,
          targetAudience
        });

        // Generate tags
        const tagsResult = await this.callAgent('yt-tag-generator', {
          concept,
          title: titleResult?.bestTitle?.title,
          keywords: analyzedKeywords,
          channelName,
          niche
        });

        // Generate hashtags
        const hashtagsResult = await this.callAgent('yt-hashtag-creator', {
          concept,
          title: titleResult?.bestTitle?.title,
          keywords: analyzedKeywords,
          niche,
          contentStyle
        });

        workflowResult.stages.push({
          name: 'content-generation',
          agents: ['yt-title-generator', 'yt-description-writer', 'yt-tag-generator', 'yt-hashtag-creator'],
          status: 'completed',
          outputs: {
            title: titleResult,
            description: descriptionResult,
            tags: tagsResult,
            hashtags: hashtagsResult
          }
        });
      }

      // Stage 4: Script Optimization (if script provided)
      if (script && !skipStages.includes('script-optimization')) {
        console.log('Stage 4: Optimizing script...');
        const analyzedKeywords = workflowResult.stages.find(s => s.name === 'keyword-analysis')?.output;

        const scriptResult = await this.callAgent('yt-script-optimizer', {
          script,
          concept,
          keywords: analyzedKeywords,
          contentStyle
        });

        workflowResult.stages.push({
          name: 'script-optimization',
          agent: 'yt-script-optimizer',
          status: 'completed',
          output: scriptResult
        });
      }

      // Stage 5: Validation
      if (!skipStages.includes('validation')) {
        console.log('Stage 5: Validating metadata...');

        const contentStage = workflowResult.stages.find(s => s.name === 'content-generation');
        const analyzedKeywords = workflowResult.stages.find(s => s.name === 'keyword-analysis')?.output;

        const validationResult = await this.callAgent('yt-metadata-validator', {
          title: contentStage?.outputs?.title?.bestTitle?.title || concept,
          description: contentStage?.outputs?.description?.description || '',
          tags: contentStage?.outputs?.tags?.tagList || [],
          hashtags: contentStage?.outputs?.hashtags?.allHashtags || [],
          keywords: analyzedKeywords,
          channelName
        });

        workflowResult.stages.push({
          name: 'validation',
          agent: 'yt-metadata-validator',
          status: 'completed',
          output: validationResult
        });
      }

      // Stage 6: Refinement (if needed)
      if (!skipStages.includes('refinement')) {
        const validationStage = workflowResult.stages.find(s => s.name === 'validation');

        if (validationStage?.output?.overallScore < 85 && maxRefinementIterations > 0) {
          console.log('Stage 6: Refining metadata...');

          const contentStage = workflowResult.stages.find(s => s.name === 'content-generation');
          const analyzedKeywords = workflowResult.stages.find(s => s.name === 'keyword-analysis')?.output;

          const refinementResult = await this.callAgent('yt-refinement-agent', {
            metadata: {
              title: contentStage?.outputs?.title?.bestTitle?.title || concept,
              description: contentStage?.outputs?.description?.description || '',
              tags: contentStage?.outputs?.tags?.tagList || [],
              hashtags: contentStage?.outputs?.hashtags?.allHashtags || []
            },
            validationResult: validationStage?.output,
            keywords: analyzedKeywords,
            concept
          });

          workflowResult.stages.push({
            name: 'refinement',
            agent: 'yt-refinement-agent',
            status: 'completed',
            output: refinementResult
          });
        }
      }

      // Compile final output
      const contentStage = workflowResult.stages.find(s => s.name === 'content-generation');
      const refinementStage = workflowResult.stages.find(s => s.name === 'refinement');
      const validationStage = workflowResult.stages.find(s => s.name === 'validation');
      const scriptStage = workflowResult.stages.find(s => s.name === 'script-optimization');

      workflowResult.finalOutput = {
        title: refinementStage?.output?.refined?.title ||
               contentStage?.outputs?.title?.bestTitle?.title ||
               concept,
        alternativeTitles: contentStage?.outputs?.title?.alternativeTitles?.map(t => t.title) || [],
        description: refinementStage?.output?.refined?.description ||
                     contentStage?.outputs?.description?.description ||
                     '',
        tags: refinementStage?.output?.refined?.tags ||
              contentStage?.outputs?.tags?.tagList ||
              [],
        hashtags: refinementStage?.output?.refined?.hashtags ||
                  contentStage?.outputs?.hashtags?.allHashtags ||
                  [],
        optimizedScript: scriptStage?.output?.optimized?.script || null,
        validation: {
          score: validationStage?.output?.overallScore || 0,
          isReadyToPublish: validationStage?.output?.isReadyToPublish || false,
          issues: validationStage?.output?.allIssues || []
        }
      };

      workflowResult.status = 'completed';
      workflowResult.completedAt = new Date().toISOString();
      workflowResult.duration = `${((Date.now() - startTime) / 1000).toFixed(2)} seconds`;

      console.log(`Workflow ${workflowId} completed in ${workflowResult.duration}`);

      return workflowResult;

    } catch (error) {
      workflowResult.status = 'failed';
      workflowResult.error = error.message;
      workflowResult.failedAt = new Date().toISOString();
      throw error;
    }
  }

  async callAgent(agentName, params) {
    const agent = this.agents[agentName];
    if (!agent) {
      throw new Error(`Unknown agent: ${agentName}`);
    }

    // Use simulation mode or live mode
    if (this.mode === 'simulation') {
      return this.simulateAgentCall(agentName, params);
    }

    console.log(`  Calling ${agentName} at ${agent.url}...`);

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error(`Timeout connecting to ${agentName}`));
      }, 30000);

      try {
        const ws = new WebSocket(agent.url);

        ws.on('open', () => {
          console.log(`  Connected to ${agentName}`);
          // Call the agent's tool
          ws.send(JSON.stringify({
            jsonrpc: '2.0',
            method: 'tools/call',
            params: {
              name: agent.tool,
              arguments: params
            },
            id: 1
          }));
        });

        ws.on('message', (data) => {
          clearTimeout(timeout);
          try {
            const response = JSON.parse(data.toString());
            ws.close();
            if (response.error) {
              reject(new Error(response.error.message));
            } else {
              console.log(`  ${agentName} responded successfully`);
              resolve(response.result?.content || response.result);
            }
          } catch (err) {
            reject(new Error(`Failed to parse response from ${agentName}: ${err.message}`));
          }
        });

        ws.on('error', (err) => {
          clearTimeout(timeout);
          console.error(`  Error from ${agentName}:`, err.message);
          // Fall back to simulation on error if agent is not required
          if (!agent.required) {
            console.log(`  Falling back to simulation for ${agentName}`);
            resolve(this.simulateAgentCall(agentName, params));
          } else {
            reject(new Error(`Failed to connect to ${agentName}: ${err.message}`));
          }
        });

        ws.on('close', () => {
          clearTimeout(timeout);
        });

      } catch (err) {
        clearTimeout(timeout);
        reject(err);
      }
    });
  }

  async simulateAgentCall(agentName, params) {
    // Simulation mode - use local mock responses
    console.log(`  [SIMULATION] Calling ${agentName}...`);

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 100));

    switch(agentName) {
      case 'yt-keyword-brainstormer':
        return this.simulateKeywordBrainstormer(params);
      case 'yt-keyword-analyzer':
        return this.simulateKeywordAnalyzer(params);
      case 'yt-title-generator':
        return this.simulateTitleGenerator(params);
      case 'yt-description-writer':
        return this.simulateDescriptionWriter(params);
      case 'yt-tag-generator':
        return this.simulateTagGenerator(params);
      case 'yt-hashtag-creator':
        return this.simulateHashtagCreator(params);
      case 'yt-script-optimizer':
        return this.simulateScriptOptimizer(params);
      case 'yt-metadata-validator':
        return this.simulateMetadataValidator(params);
      case 'yt-refinement-agent':
        return this.simulateRefinementAgent(params);
      default:
        throw new Error(`Unknown agent: ${agentName}`);
    }
  }

  // Simulation methods for each agent
  simulateKeywordBrainstormer({ concept, targetAudience, contentStyle, depth }) {
    const keywords = [];
    const year = new Date().getFullYear();

    // Primary keywords
    keywords.push({ keyword: concept, category: 'primary', searchVolume: 'high', competition: 'high', relevance: 1.0 });
    keywords.push({ keyword: `${concept} tutorial`, category: 'primary', searchVolume: 'medium', competition: 'medium', relevance: 0.95 });

    // Secondary keywords
    keywords.push({ keyword: `how to ${concept}`, category: 'secondary', searchVolume: 'medium', competition: 'medium', relevance: 0.85 });
    keywords.push({ keyword: `best ${concept}`, category: 'secondary', searchVolume: 'medium', competition: 'high', relevance: 0.80 });
    keywords.push({ keyword: `${concept} guide`, category: 'secondary', searchVolume: 'medium', competition: 'medium', relevance: 0.80 });

    // Long-tail keywords
    keywords.push({ keyword: `${concept} for beginners`, category: 'long-tail', searchVolume: 'low', competition: 'low', relevance: 0.70 });
    keywords.push({ keyword: `${concept} ${year}`, category: 'long-tail', searchVolume: 'low', competition: 'low', relevance: 0.70 });

    return {
      concept,
      targetAudience,
      contentStyle,
      totalKeywords: keywords.length,
      keywords
    };
  }

  simulateKeywordAnalyzer({ keywords, concept, niche }) {
    const analyzed = (keywords || []).map((kw, index) => ({
      ...kw,
      opportunityScore: Math.max(40, 90 - index * 5),
      analysis: {
        competitionScore: 50,
        volumeScore: 60,
        trendDirection: index < 3 ? 'rising' : 'stable'
      }
    }));

    return {
      concept,
      niche,
      totalAnalyzed: analyzed.length,
      recommended: {
        primary: analyzed.filter(k => k.category === 'primary'),
        secondary: analyzed.filter(k => k.category === 'secondary'),
        longTail: analyzed.filter(k => k.category === 'long-tail')
      },
      allKeywords: analyzed
    };
  }

  simulateTitleGenerator({ concept, contentStyle, targetAudience }) {
    const year = new Date().getFullYear();
    const titles = [
      { title: `${concept} - Complete Guide (${year})`, seoScore: 85 },
      { title: `How to ${concept}: Step-by-Step Tutorial`, seoScore: 82 },
      { title: `Master ${concept}: From Beginner to Pro`, seoScore: 78 },
      { title: `${concept} Tutorial for ${targetAudience || 'Beginners'}`, seoScore: 75 },
      { title: `The Ultimate ${concept} Guide ${year}`, seoScore: 80 }
    ];

    return {
      concept,
      contentStyle,
      titles,
      bestTitle: titles[0],
      alternativeTitles: titles.slice(1)
    };
  }

  simulateDescriptionWriter({ title, concept, contentStyle }) {
    const description = `${title}

In this comprehensive ${contentStyle || 'video'}, you'll learn everything you need to know about ${concept}.

WHAT YOU'LL LEARN:
* The fundamentals of ${concept}
* Practical tips and techniques
* Common mistakes to avoid
* Pro tips from experience

TIMESTAMPS:
0:00 - Introduction
(Update with actual timestamps)

----------------------------------------
LIKE this video if you found it helpful!
SUBSCRIBE for more content!
COMMENT with your questions!
----------------------------------------

#${concept.replace(/\s+/g, '')} #tutorial #${new Date().getFullYear()}`;

    return {
      title,
      concept,
      description,
      analysis: { seoScore: 80, rating: 'good' }
    };
  }

  simulateTagGenerator({ concept, channelName }) {
    const tags = [
      concept.toLowerCase(),
      `${concept.toLowerCase()} tutorial`,
      `how to ${concept.toLowerCase()}`,
      `${concept.toLowerCase()} guide`,
      `${concept.toLowerCase()} ${new Date().getFullYear()}`,
      `learn ${concept.toLowerCase()}`,
      `${concept.toLowerCase()} tips`
    ];

    if (channelName) {
      tags.push(channelName.toLowerCase());
    }

    return {
      concept,
      tagList: tags,
      tags: tags.map(t => ({ tag: t, category: 'generated' })),
      copyPasteFormat: tags.join(', ')
    };
  }

  simulateHashtagCreator({ concept, niche }) {
    const hashtags = [
      `#${concept.replace(/\s+/g, '').toLowerCase()}`,
      '#tutorial',
      '#howto',
      `#${niche || 'content'}`,
      `#${new Date().getFullYear()}`
    ];

    return {
      concept,
      hashtags: hashtags.map(h => ({ hashtag: h, type: 'generated' })),
      allHashtags: hashtags,
      formatted: { spaced: hashtags.join(' ') }
    };
  }

  simulateScriptOptimizer({ script, concept }) {
    return {
      concept,
      original: { script, wordCount: script.split(/\s+/).length },
      optimized: {
        script: script + '\n\nIf you found this helpful, subscribe for more!',
        wordCount: script.split(/\s+/).length + 8
      },
      improvements: { keywordsAdded: 2, engagementPointsAdded: 1 }
    };
  }

  simulateMetadataValidator({ title, description, tags, hashtags }) {
    const score = Math.min(100, 70 + Math.floor(Math.random() * 25));
    return {
      overallScore: score,
      overallRating: score >= 85 ? 'excellent' : score >= 70 ? 'good' : 'fair',
      isReadyToPublish: score >= 70,
      allIssues: score < 85 ? [{ severity: 'suggestion', message: 'Consider adding more keywords' }] : []
    };
  }

  simulateRefinementAgent({ metadata, concept }) {
    return {
      concept,
      refined: {
        title: metadata.title.includes(new Date().getFullYear())
          ? metadata.title
          : `${metadata.title} (${new Date().getFullYear()})`,
        description: metadata.description,
        tags: metadata.tags,
        hashtags: metadata.hashtags
      },
      changes: [{ component: 'title', type: 'modified', reason: 'added year' }]
    };
  }

  getWorkflowStatus({ workflowId }) {
    // In a real implementation, this would check a workflow store
    return {
      workflowId,
      status: 'unknown',
      message: 'Workflow tracking not implemented in simulation mode'
    };
  }

  listAgents() {
    return {
      agents: Object.entries(this.agents).map(([name, config]) => ({
        name,
        tool: config.tool,
        description: config.description,
        required: config.required
      })),
      workflowStages: this.workflowStages,
      totalAgents: Object.keys(this.agents).length
    };
  }
}

// Start the server
const server = new YTOrchestrator();
server.start();

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing WebSocket server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing WebSocket server');
  process.exit(0);
});
