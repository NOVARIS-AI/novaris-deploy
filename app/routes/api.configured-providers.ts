import type { LoaderFunction } from 'react-router';

import { LLMManager } from '~/lib/modules/llm/manager';
import { PROVIDER_LIST } from '~/utils/constants';

interface ConfiguredProvider {
  name: string;
  displayName?: string;
  isConfigured: boolean;
  configMethod: 'environment' | 'none';
}

/**
 * API endpoint that detects which providers are configured via environment variables
 * This helps auto-enable providers that have been set up by the user
 */
export const loader: LoaderFunction = async ({ context }) => {
  try {
    const llmManager = LLMManager.getInstance(context?.cloudflare?.env as any);
    const configuredProviders: ConfiguredProvider[] = [];

    // Check each local provider for environment configuration
    for (const providerName of PROVIDER_LIST.map((provider) => provider.name)) {
      const providerInstance = llmManager.getProvider(providerName);

      let isConfigured = false;
      let configMethod: 'environment' | 'none' = 'none';

      /*
       * Detect Novaris' configured server providers independently of model-registry
       * initialization so the UI never falls back to OpenRouter just because the
       * provider list is still loading.
       */
      const runtimeEnv = (context?.cloudflare?.env ?? {}) as unknown as Record<string, unknown>;
      const runtimeValue = (key: string) => runtimeEnv[key] || process.env[key] || llmManager.env[key];

      const expectedKey =
        providerName === 'Google'
          ? 'GOOGLE_GENERATIVE_AI_API_KEY'
          : providerName === 'Groq'
            ? 'GROQ_API_KEY'
            : undefined;

      if (expectedKey) {
        const value = runtimeValue(expectedKey);

        if (
          typeof value === 'string' &&
          value.trim().length > 10 &&
          !value.includes('your_') &&
          !value.includes('_here')
        ) {
          isConfigured = true;
          configMethod = 'environment';
        }
      }

      if (providerInstance) {
        const config = providerInstance.config;

        /*
         * Explicit server-side readiness for the two Novaris production providers.
         * GitHub Actions secrets are not automatically available at Worker runtime;
         * Cloudflare Worker bindings are read here without ever returning secret values.
         */
        const runtimeEnv = (context?.cloudflare?.env ?? {}) as unknown as Record<string, unknown>;

        const runtimeValue = (key: string) => runtimeEnv[key] || process.env[key] || llmManager.env[key];

        const expectedKey =
          providerName === 'Google'
            ? 'GOOGLE_GENERATIVE_AI_API_KEY'
            : providerName === 'Groq'
              ? 'GROQ_API_KEY'
              : undefined;

        if (expectedKey) {
          const value = runtimeValue(expectedKey);

          if (
            typeof value === 'string' &&
            value.trim().length > 10 &&
            !value.includes('your_') &&
            !value.includes('_here')
          ) {
            isConfigured = true;
            configMethod = 'environment';
          }
        }

        /*
         * Explicitly detect the server-side Gemini key in both Workers and Node runtimes.
         * Only expose readiness metadata; never return the secret value.
         */
        if (providerName === 'Google') {
          const env = context?.cloudflare?.env as unknown as Record<string, unknown> | undefined;

          const googleKey =
            env?.GOOGLE_GENERATIVE_AI_API_KEY ||
            process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
            llmManager.env.GOOGLE_GENERATIVE_AI_API_KEY;

          if (
            typeof googleKey === 'string' &&
            googleKey.trim().length > 10 &&
            !googleKey.includes('your_') &&
            !googleKey.includes('_here')
          ) {
            isConfigured = true;
            configMethod = 'environment';
          }
        }

        /*
         * Check if required environment variables are set
         * For providers with baseUrlKey (Ollama, LMStudio, OpenAILike)
         */
        if (config.baseUrlKey) {
          const baseUrlEnvVar = config.baseUrlKey;
          const cloudflareEnv = (context?.cloudflare?.env as unknown as Record<string, any>)?.[baseUrlEnvVar];
          const processEnv = process.env[baseUrlEnvVar];
          const managerEnv = llmManager.env[baseUrlEnvVar];

          const envBaseUrl = cloudflareEnv || processEnv || managerEnv;

          /*
           * Only consider configured if environment variable is explicitly set
           * Don't count default config.baseUrl values or placeholder values
           */
          const isValidEnvValue =
            envBaseUrl &&
            typeof envBaseUrl === 'string' &&
            envBaseUrl.trim().length > 0 &&
            !envBaseUrl.includes('your_') && // Filter out placeholder values like "your_openai_like_base_url_here"
            !envBaseUrl.includes('_here') &&
            envBaseUrl.startsWith('http'); // Must be a valid URL

          if (isValidEnvValue) {
            isConfigured = true;
            configMethod = 'environment';
          }
        }

        // For providers that might need API keys as well (check this separately, not as fallback)
        if (config.apiTokenKey && !isConfigured) {
          const apiTokenEnvVar = config.apiTokenKey;

          const envApiToken =
            (context?.cloudflare?.env as Record<string, any>)?.[apiTokenEnvVar] ||
            process.env[apiTokenEnvVar] ||
            llmManager.env[apiTokenEnvVar];

          // Only consider configured if API key is set and not a placeholder
          const isValidApiToken =
            envApiToken &&
            typeof envApiToken === 'string' &&
            envApiToken.trim().length > 0 &&
            !envApiToken.includes('your_') && // Filter out placeholder values
            !envApiToken.includes('_here') &&
            envApiToken.length > 10; // API keys are typically longer than 10 chars

          if (isValidApiToken) {
            isConfigured = true;
            configMethod = 'environment';
          }
        }
      }

      configuredProviders.push({
        name: providerName,
        displayName: providerName === 'Google' ? 'Gemini' : providerName,
        isConfigured,
        configMethod,
      });
    }

    return Response.json({
      providers: configuredProviders,
    });
  } catch (error) {
    console.error('Error detecting configured providers:', error);

    // Return default state on error
    return Response.json({
      providers: PROVIDER_LIST.map((provider) => ({
        name: provider.name,
        displayName: provider.name === 'Google' ? 'Gemini' : provider.name,
        isConfigured: false,
        configMethod: 'none' as const,
      })),
    });
  }
};
