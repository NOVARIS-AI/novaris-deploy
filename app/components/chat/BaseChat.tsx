import { useStore } from '@nanostores/react';
import * as Tooltip from '@radix-ui/react-tooltip';
import type { UIMessage } from 'ai';
import { computed } from 'nanostores';
import React, { lazy, Suspense, type RefCallback, useEffect, useState } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { getApiKeysFromCookies } from './APIKeyManager';
import styles from './BaseChat.module.scss';
import ChatAlert from './ChatAlert';
import { ChatBox } from './ChatBox';
import GitCloneButton from './GitCloneButton';
import LlmErrorAlert from './LLMApiAlert';
import type { DisplayMessage } from './Messages.client';
import ProgressCompilation from './ProgressCompilation';
import StarterTemplates from './StarterTemplates';
import { ToolApprovalTray } from './ToolApprovalTray';
import { loadTranscript, transcriptModule } from './load-transcript';
import { ExamplePrompts } from '~/components/chat/ExamplePrompts';
import { ImportFolderButton } from '~/components/chat/ImportFolderButton';
import { ImportZipButton } from '~/components/chat/ImportZipButton';
import DeployChatAlert from '~/components/deploy/DeployAlert';
import { Menu } from '~/components/sidebar/Menu.client';
import type { ElementInfo } from '~/components/workbench/Inspector';
import { WorkbenchReopenButton } from '~/components/workbench/WorkbenchReopenButton';
import { API_KEYS_UPDATED_EVENT, type ApiKeysUpdatedDetail } from '~/lib/api/apiKeys';
import { removeSecureCookie, setSecureCookie } from '~/lib/api/secure-cookies';

const LazyWorkbench = lazy(() =>
  import('~/components/workbench/Workbench.client').then((m) => ({ default: m.Workbench })),
);

import { StickToBottom, useStickToBottomContext } from '~/lib/hooks';
import type { ModelInfo } from '~/lib/modules/llm/types';
import { expoUrlAtom } from '~/lib/stores/qrCodeStore';
import { workbenchStore } from '~/lib/stores/workbench';
import type { ActionAlert, DeployAlert, LlmErrorAlertType } from '~/types/actions';
import type { ProgressAnnotation } from '~/types/context';
import type { DesignScheme } from '~/types/design-scheme';
import type { ProviderInfo } from '~/types/model';
import { classNames } from '~/utils/classNames';
import { PROVIDER_LIST } from '~/utils/constants';

const TEXTAREA_MIN_HEIGHT = 76;

const hasWorkbenchContent = computed(
  [workbenchStore.files, workbenchStore.artifacts],
  (files, artifacts) => Object.keys(files).length > 0 || Object.keys(artifacts).length > 0,
);

interface BaseChatProps {
  textareaRef?: React.RefObject<HTMLTextAreaElement | null> | undefined;
  messageRef?: RefCallback<HTMLDivElement> | undefined;
  scrollRef?: RefCallback<HTMLDivElement> | undefined;
  showChat?: boolean;
  chatStarted?: boolean;
  showSidebar?: boolean;
  isSavedChat?: boolean;
  isStreaming?: boolean;
  onStreamingChange?: (streaming: boolean) => void;
  messages?: DisplayMessage[];
  archivedMessages?: UIMessage[];
  description?: string;
  enhancingPrompt?: boolean;
  promptEnhanced?: boolean;
  input?: string;
  model?: string;
  setModel?: (model: string) => void;
  provider?: ProviderInfo;
  setProvider?: (provider: ProviderInfo) => void;
  providerList?: ProviderInfo[];
  handleStop?: () => void;
  sendMessage?: (event: React.UIEvent, messageInput?: string) => void;
  handleInputChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  enhancePrompt?: () => void;
  importChat?: (description: string, messages: UIMessage[]) => Promise<void>;
  exportChat?: () => void;
  uploadedFiles?: File[];
  setUploadedFiles?: (files: File[]) => void;
  imageDataList?: string[];
  setImageDataList?: (dataList: string[]) => void;
  actionAlert?: ActionAlert;
  clearAlert?: () => void;
  deployAlert?: DeployAlert;
  _clearDeployAlert?: () => void;
  llmErrorAlert?: LlmErrorAlertType;
  clearLlmErrorAlert?: () => void;
  progressAnnotations?: ProgressAnnotation[];
  chatMode?: 'discuss' | 'build';
  setChatMode?: (mode: 'discuss' | 'build') => void;
  agentMode?: boolean;
  setAgentMode?: (enabled: boolean) => void;
  append?: (message: UIMessage) => void;
  designScheme?: DesignScheme;
  setDesignScheme?: (scheme: DesignScheme) => void;
  selectedElement?: ElementInfo | null;
  setSelectedElement?: (element: ElementInfo | null) => void;
  addToolOutput?: (options: { tool: string; toolCallId: string; output: unknown }) => void;
}

export const BaseChat = React.forwardRef<HTMLDivElement, BaseChatProps>(
  (
    {
      textareaRef,
      showChat = true,
      chatStarted = false,
      showSidebar = true,
      isSavedChat = false,
      isStreaming = false,
      onStreamingChange,
      model,
      setModel,
      provider,
      setProvider,
      providerList,
      input = '',
      enhancingPrompt,
      handleInputChange,

      // promptEnhanced,
      enhancePrompt,
      sendMessage,
      handleStop,
      importChat,
      exportChat,
      uploadedFiles = [],
      setUploadedFiles,
      imageDataList = [],
      setImageDataList,
      messages,
      archivedMessages,
      actionAlert,
      clearAlert,
      deployAlert,
      _clearDeployAlert,
      llmErrorAlert,
      clearLlmErrorAlert,
      progressAnnotations: incomingProgressAnnotations,
      chatMode,
      setChatMode,
      agentMode,
      setAgentMode,
      append,
      designScheme,
      setDesignScheme,
      selectedElement,
      setSelectedElement,
      addToolOutput = () => {
        throw new Error('addToolOutput not implemented');
      },
    },
    ref,
  ) => {
    const TEXTAREA_MAX_HEIGHT = chatStarted ? 400 : 200;
    const [apiKeys, setApiKeys] = useState<Record<string, string>>(getApiKeysFromCookies());
    const [modelList, setModelList] = useState<ModelInfo[]>([]);
    const [isModelSettingsCollapsed, setIsModelSettingsCollapsed] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
    const [transcript, setTranscript] = useState('');
    const [isModelLoading, setIsModelLoading] = useState<string | undefined>('all');

    const expoUrl = useStore(expoUrlAtom);
    const showWorkbench = useStore(workbenchStore.showWorkbench);
    const workbenchHasContent = useStore(hasWorkbenchContent);
    const [requestedWorkbench, setRequestedWorkbench] = useState(false);
    const shouldLoadWorkbench = !isSavedChat || requestedWorkbench || workbenchHasContent || !showChat;
    const [qrModalOpen, setQrModalOpen] = useState(false);
    const { component: Transcript, failed: transcriptError } = useStore(transcriptModule);

    useEffect(() => {
      if (chatStarted) {
        void loadTranscript().catch((error) => console.error('Failed to load chat transcript', error));
      }
    }, [chatStarted]);

    useEffect(() => {
      if (expoUrl) {
        setQrModalOpen(true);
      }
    }, [expoUrl]);

    useEffect(() => {
      console.log(transcript);
    }, [transcript]);

    useEffect(() => {
      onStreamingChange?.(isStreaming);
    }, [isStreaming, onStreamingChange]);

    useEffect(() => {
      if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onresult = (event) => {
          const transcript = Array.from(event.results)
            .map((result) => result[0])
            .map((result) => result.transcript)
            .join('');

          setTranscript(transcript);

          if (handleInputChange) {
            const syntheticEvent = {
              target: { value: transcript },
            } as React.ChangeEvent<HTMLTextAreaElement>;
            handleInputChange(syntheticEvent);
          }
        };

        recognition.onerror = (event) => {
          console.error('Speech recognition error:', event.error);
          setIsListening(false);
        };

        setRecognition(recognition);
      }
    }, []);

    useEffect(() => {
      if (typeof window !== 'undefined') {
        let parsedApiKeys: Record<string, string> | undefined = {};

        try {
          parsedApiKeys = getApiKeysFromCookies();
          setApiKeys(parsedApiKeys);
        } catch (error) {
          console.error('Error loading API keys from cookies:', error);
          removeSecureCookie('apiKeys');
        }

        setIsModelLoading('all');

        if (!providerList?.length) {
          setModelList([]);
          setIsModelLoading(undefined);

          return;
        }

        const activeProviderNames = providerList.map((activeProvider) => activeProvider.name).join(',');

        fetch(`/api/models?providers=${encodeURIComponent(activeProviderNames)}`)
          .then((response) => response.json())
          .then((data) => {
            const typedData = data as { modelList: ModelInfo[] };
            setModelList(typedData.modelList);
          })
          .catch((error) => {
            console.error('Error fetching model list:', error);
          })
          .finally(() => {
            setIsModelLoading(undefined);
          });
      }
    }, [providerList]);

    const onApiKeysChange = async (providerName: string, apiKey: string) => {
      const newApiKeys = { ...apiKeys, [providerName]: apiKey };
      setApiKeys(newApiKeys);
      setSecureCookie('apiKeys', JSON.stringify(newApiKeys));

      setIsModelLoading(providerName);

      let providerModels: ModelInfo[] = [];

      try {
        const response = await fetch(`/api/models/${encodeURIComponent(providerName)}`);
        const data = await response.json();
        providerModels = (data as { modelList: ModelInfo[] }).modelList;
      } catch (error) {
        console.error('Error loading dynamic models for:', providerName, error);
      }

      // Only update models for the specific provider
      setModelList((prevModels) => {
        const otherModels = prevModels.filter((model) => model.provider !== providerName);
        return [...otherModels, ...providerModels];
      });
      setIsModelLoading(undefined);
    };

    useEffect(() => {
      const handleApiKeysUpdated = (event: Event) => {
        const { apiKeys, providerName } = (event as CustomEvent<ApiKeysUpdatedDetail>).detail;
        setApiKeys(apiKeys);
        setIsModelLoading(providerName);

        fetch(`/api/models/${encodeURIComponent(providerName)}`)
          .then((response) => response.json())
          .then((data) => {
            const providerModels = (data as { modelList: ModelInfo[] }).modelList;
            setModelList((currentModels) => [
              ...currentModels.filter((model) => model.provider !== providerName),
              ...providerModels,
            ]);
          })
          .catch((error) => {
            console.error('Error loading dynamic models for:', providerName, error);
          })
          .finally(() => setIsModelLoading(undefined));
      };

      window.addEventListener(API_KEYS_UPDATED_EVENT, handleApiKeysUpdated);

      return () => window.removeEventListener(API_KEYS_UPDATED_EVENT, handleApiKeysUpdated);
    }, []);

    const startListening = () => {
      if (recognition) {
        recognition.start();
        setIsListening(true);
      }
    };

    const stopListening = () => {
      if (recognition) {
        recognition.stop();
        setIsListening(false);
      }
    };

    const handleSendMessage = (event: React.UIEvent, messageInput?: string) => {
      if (sendMessage) {
        sendMessage(event, messageInput);
        setSelectedElement?.(null);

        if (recognition) {
          recognition.abort(); // Stop current recognition
          setTranscript(''); // Clear transcript
          setIsListening(false);

          // Clear the input by triggering handleInputChange with empty value
          if (handleInputChange) {
            const syntheticEvent = {
              target: { value: '' },
            } as React.ChangeEvent<HTMLTextAreaElement>;
            handleInputChange(syntheticEvent);
          }
        }
      }
    };

    const handleFileUpload = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';

      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];

        if (file) {
          const reader = new FileReader();

          reader.onload = (e) => {
            const base64Image = e.target?.result as string;
            setUploadedFiles?.([...uploadedFiles, file]);
            setImageDataList?.([...imageDataList, base64Image]);
          };
          reader.readAsDataURL(file);
        }
      };

      input.click();
    };

    const handlePaste = async (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;

      if (!items) {
        return;
      }

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();

          const file = item.getAsFile();

          if (file) {
            const reader = new FileReader();

            reader.onload = (e) => {
              const base64Image = e.target?.result as string;
              setUploadedFiles?.([...uploadedFiles, file]);
              setImageDataList?.([...imageDataList, base64Image]);
            };
            reader.readAsDataURL(file);
          }

          break;
        }
      }
    };

    const baseChat = (
      <div
        ref={ref}
        className={classNames(
          styles.BaseChat,
          'relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden bg-[#0b0f14] text-zinc-100 novaris-mission-control',
        )}
        data-chat-visible={showChat}
      >
        <header className="novaris-mission-topbar">
          <a className="novaris-mission-brand" href="/" aria-label="NOVARIS home">
            <span className="novaris-mission-mark">N</span>
            <span><strong>NOVARIS</strong><small>MISSION CONTROL</small></span>
          </a>
          <div className="novaris-mission-project">
            <span className="novaris-mission-status"><i /> WORKSPACE READY</span>
            <span className="novaris-mission-separator">/</span>
            <span>Untitled project</span>
          </div>
          <div className="novaris-mission-actions">
            <button type="button" className="novaris-command-trigger" onClick={() => textareaRef?.current?.focus()} aria-label="Focus AI command input">
              <i className="i-ph:magnifying-glass" />
              <span>Ask NOVARIS</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button type="button" className="novaris-ai-trigger" onClick={() => textareaRef?.current?.focus()}>
              <i className="i-ph:sparkle" /> AI Assistant
            </button>
          </div>
        </header>
        {showSidebar && <ClientOnly>{() => <Menu />}</ClientOnly>}
        {chatStarted && showChat && (!showWorkbench || !shouldLoadWorkbench) && (
          <WorkbenchReopenButton
            onClick={() => {
              setRequestedWorkbench(true);
              workbenchStore.showWorkbench.set(true);
            }}
          />
        )}
        <div className="novaris-mission-shell flex min-h-0 min-w-0 flex-1 overflow-hidden w-full">
          <nav className="novaris-mission-rail" aria-label="Workspace navigation">
            <button type="button" className="active" aria-label="Preview" title="Preview" onClick={() => { workbenchStore.showWorkbench.set(true); workbenchStore.currentView.set('preview'); }}>
              <i className="i-ph:monitor" /><span>Preview</span>
            </button>
            <button type="button" aria-label="Code editor" title="Code" onClick={() => { workbenchStore.showWorkbench.set(true); workbenchStore.currentView.set('code'); }}>
              <i className="i-ph:code" /><span>Code</span>
            </button>
            <button type="button" aria-label="Changes" title="Changes" onClick={() => { workbenchStore.showWorkbench.set(true); workbenchStore.currentView.set('diff'); }}>
              <i className="i-ph:git-diff" /><span>Changes</span>
            </button>
            <button type="button" aria-label="Terminal" title="Terminal" onClick={() => { workbenchStore.showWorkbench.set(true); workbenchStore.showTerminal.set(true); }}>
              <i className="i-ph:terminal-window" /><span>Terminal</span>
            </button>
            <span className="novaris-rail-spacer" />
            <button type="button" aria-label="Focus NOVARIS AI" title="NOVARIS AI" onClick={() => textareaRef?.current?.focus()}>
              <i className="i-ph:sparkle" /><span>AI</span>
            </button>
          </nav>
          <div
            className={classNames(
              styles.Chat,
              classNames('novaris-ai-drawer flex min-h-0 min-w-0 flex-1 flex-col h-full overflow-hidden', showWorkbench ? 'lg:flex-none lg:w-[var(--chat-min-width)] lg:max-w-[var(--chat-min-width)]' : 'lg:min-w-[var(--chat-min-width)]'),
            )}
          >
            {!chatStarted && (
              <section id="intro" className="novaris-builder-intro">
                <div className="novaris-builder-kicker">
                  <span className="novaris-builder-mark">N</span>
                  <span>THE NOVARIS BUILD ENVIRONMENT</span>
                  <span className="novaris-builder-live">
                    <i /> READY
                  </span>
                </div>
                <div className="novaris-builder-heading">
                  <div>
                    <p className="novaris-builder-overline">IDEA IN. PRODUCT OUT.</p>
                    <h1>
                      Build your next
                      <br />
                      <span>big idea.</span>
                    </h1>
                    <p className="novaris-builder-description">
                      Describe what you want to create. NOVARIS turns your instructions into a real project you can
                      edit, preview and deploy.
                    </p>
                  </div>
                  <div className="novaris-builder-visual" aria-hidden="true">
                    <div className="novaris-visual-window">
                      <div className="novaris-visual-toolbar">
                        <i />
                        <i />
                        <i />
                        <span>your-project</span>
                      </div>
                      <div className="novaris-visual-content">
                        <div className="novaris-visual-sidebar">
                          <b />
                          <i />
                          <i />
                          <i />
                          <i />
                        </div>
                        <div className="novaris-visual-main">
                          <b />
                          <span />
                          <span />
                          <div>
                            <i />
                            <i />
                            <i />
                          </div>
                        </div>
                      </div>
                      <div className="novaris-visual-status">
                        <i /> Preview environment <span>LIVE</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="novaris-builder-section-label">
                  <span>START WITH A PROJECT TYPE</span>
                  <span>
                    SELECT A STARTER <i className="i-ph:arrow-down-right" />
                  </span>
                </div>
                <div className="novaris-builder-starters">
                  {[
                    {
                      title: 'Web application',
                      detail: 'Dashboards, SaaS and platforms',
                      prompt:
                        'Build a modern web application with a polished responsive interface, clear navigation and functional core screens.',
                      icon: 'i-ph:browser',
                    },
                    {
                      title: 'Online store',
                      detail: 'Products, cart and checkout',
                      prompt:
                        'Build a responsive online store with a product catalogue, product details, shopping cart and checkout experience.',
                      icon: 'i-ph:shopping-bag-open',
                    },
                    {
                      title: 'Mobile experience',
                      detail: 'Mobile-first app interfaces',
                      prompt:
                        'Build a mobile-first application with a polished navigation system, useful screens and responsive interactions.',
                      icon: 'i-ph:device-mobile',
                    },
                    {
                      title: 'AI product',
                      detail: 'Assistants and AI-powered tools',
                      prompt:
                        'Build an AI-powered product with a chat interface, conversation history, useful tool panels and a refined responsive UI.',
                      icon: 'i-ph:sparkle',
                    },
                  ].map((item, index) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={(event) => handleSendMessage(event, item.prompt)}
                      className="novaris-builder-starter"
                    >
                      <span className="novaris-starter-index">0{index + 1}</span>
                      <span className="novaris-starter-icon">
                        <i className={item.icon} />
                      </span>
                      <span className="novaris-starter-copy">
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                      </span>
                      <i className="i-ph:arrow-up-right novaris-starter-arrow" />
                    </button>
                  ))}
                </div>
                <div className="novaris-builder-capabilities">
                  <span>
                    <i className="i-ph:code" /> Code editor
                  </span>
                  <span>
                    <i className="i-ph:eye" /> Live preview
                  </span>
                  <span>
                    <i className="i-ph:terminal-window" /> Terminal
                  </span>
                  <span>
                    <i className="i-ph:cloud-arrow-up" /> Deployment
                  </span>
                </div>
              </section>
            )}
            <StickToBottom
              className={classNames('pt-6 px-2 sm:px-6 relative', {
                'h-full min-h-0 flex flex-col modern-scrollbar': chatStarted,
              })}
              resize={isSavedChat && !isStreaming ? 'instant' : 'smooth'}
              initial={isSavedChat ? 'instant' : 'smooth'}
            >
              <StickToBottom.Content className="flex flex-col gap-4 relative ">
                {chatStarted && Transcript && (
                  <Transcript
                    className="flex flex-col w-full flex-1 max-w-chat pb-4 mx-auto z-1"
                    messages={messages}
                    archivedMessages={archivedMessages}
                    isStreaming={isStreaming}
                    append={append}
                    chatMode={chatMode}
                    setChatMode={setChatMode}
                    provider={provider}
                    model={model}
                    addToolResult={addToolOutput}
                  />
                )}
                {chatStarted && !Transcript && (
                  <p
                    role={transcriptError ? 'alert' : 'status'}
                    className="mx-auto text-sm text-bolt-elements-textSecondary"
                  >
                    {transcriptError ? 'Couldn’t load the transcript.' : 'Loading transcript…'}
                  </p>
                )}
                <ScrollToBottom />
              </StickToBottom.Content>
              <div
                className={classNames('my-auto flex flex-col gap-2 w-full max-w-chat mx-auto z-prompt mb-6', {
                  'sticky bottom-2': chatStarted,
                })}
              >
                <div className="flex flex-col gap-2">
                  {deployAlert && (
                    <DeployChatAlert
                      alert={deployAlert}
                      clearAlert={() => _clearDeployAlert?.()}
                      postMessage={(message: string | undefined) => {
                        sendMessage?.({} as any, message);
                      }}
                    />
                  )}
                  {actionAlert && (
                    <ChatAlert
                      alert={actionAlert}
                      clearAlert={() => clearAlert?.()}
                      postMessage={(message) => {
                        sendMessage?.({} as any, message);
                        clearAlert?.();
                      }}
                    />
                  )}
                  {llmErrorAlert && <LlmErrorAlert alert={llmErrorAlert} clearAlert={() => clearLlmErrorAlert?.()} />}
                </div>
                {chatMode === 'build' && <ToolApprovalTray messages={messages} addToolOutput={addToolOutput} />}
                {incomingProgressAnnotations && <ProgressCompilation data={incomingProgressAnnotations} />}
                <ChatBox
                  isModelSettingsCollapsed={isModelSettingsCollapsed}
                  setIsModelSettingsCollapsed={setIsModelSettingsCollapsed}
                  provider={provider}
                  setProvider={setProvider}
                  providerList={providerList || (PROVIDER_LIST as ProviderInfo[])}
                  model={model}
                  setModel={setModel}
                  modelList={modelList}
                  apiKeys={apiKeys}
                  isModelLoading={isModelLoading}
                  onApiKeysChange={onApiKeysChange}
                  uploadedFiles={uploadedFiles}
                  setUploadedFiles={setUploadedFiles}
                  imageDataList={imageDataList}
                  setImageDataList={setImageDataList}
                  textareaRef={textareaRef}
                  input={input}
                  handleInputChange={handleInputChange}
                  handlePaste={handlePaste}
                  TEXTAREA_MIN_HEIGHT={TEXTAREA_MIN_HEIGHT}
                  TEXTAREA_MAX_HEIGHT={TEXTAREA_MAX_HEIGHT}
                  isStreaming={isStreaming}
                  handleStop={handleStop}
                  handleSendMessage={handleSendMessage}
                  enhancingPrompt={enhancingPrompt}
                  enhancePrompt={enhancePrompt}
                  isListening={isListening}
                  startListening={startListening}
                  stopListening={stopListening}
                  chatStarted={chatStarted}
                  exportChat={exportChat}
                  qrModalOpen={qrModalOpen}
                  setQrModalOpen={setQrModalOpen}
                  handleFileUpload={handleFileUpload}
                  chatMode={chatMode}
                  setChatMode={setChatMode}
                  agentMode={agentMode}
                  setAgentMode={setAgentMode}
                  designScheme={designScheme}
                  setDesignScheme={setDesignScheme}
                  selectedElement={selectedElement}
                  setSelectedElement={setSelectedElement}
                />
              </div>
            </StickToBottom>
            <div className="flex flex-col justify-center">
              {!chatStarted && (
                <div className="flex flex-wrap justify-center gap-2 px-3">
                  <ImportFolderButton
                    importChat={importChat}
                    className={classNames(
                      'gap-2 bg-bolt-elements-background-depth-1',
                      'text-bolt-elements-textPrimary',
                      'hover:bg-bolt-elements-background-depth-2',
                      'border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]',
                      'h-10 px-4 py-2 min-w-[120px] justify-center',
                      'transition-all duration-200 ease-in-out rounded-lg',
                    )}
                  />
                  <ImportZipButton
                    importChat={importChat}
                    className={classNames(
                      'gap-2 bg-bolt-elements-background-depth-1',
                      'text-bolt-elements-textPrimary',
                      'hover:bg-bolt-elements-background-depth-2',
                      'border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)]',
                      'h-10 px-4 py-2 min-w-[120px] justify-center',
                      'transition-all duration-200 ease-in-out rounded-lg',
                    )}
                  />
                  <GitCloneButton importChat={importChat} />
                </div>
              )}
              <div className="flex flex-col gap-5">
                {!chatStarted &&
                  ExamplePrompts(sendMessage ? (isStreaming ? handleStop : handleSendMessage) : undefined)}
                {!chatStarted && <StarterTemplates />}
              </div>
            </div>
          </div>
          <ClientOnly>
            {() => (
              <Suspense fallback={<div className="fixed inset-y-0 right-0 z-workbench flex w-[var(--workbench-inner-width)] items-center justify-center bg-[#111113] text-sm text-zinc-400">Loading workspace…</div>}>
                <LazyWorkbench
                  chatStarted={chatStarted}
                  isStreaming={isStreaming}
                  selectedElement={selectedElement}
                  setSelectedElement={setSelectedElement}
                  exportChat={exportChat}
                />
              </Suspense>
            )}
          </ClientOnly>
        </div>
      </div>
    );

    return <Tooltip.Provider delayDuration={200}>{baseChat}</Tooltip.Provider>;
  },
);

function ScrollToBottom() {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext();

  return (
    !isAtBottom && (
      <>
        <div className="sticky bottom-0 left-0 right-0 bg-gradient-to-t from-bolt-elements-background-depth-1 to-transparent h-20 z-10" />
        <button
          className="sticky z-50 bottom-0 left-0 right-0 text-4xl rounded-lg px-1.5 py-0.5 flex items-center justify-center mx-auto gap-2 bg-bolt-elements-background-depth-2 border border-bolt-elements-borderColor text-bolt-elements-textPrimary text-sm"
          onClick={() => scrollToBottom()}
        >
          Go to last message
          <span className="i-ph:arrow-down animate-bounce" />
        </button>
      </>
    )
  );
}
