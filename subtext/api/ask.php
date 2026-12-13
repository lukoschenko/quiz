<?php
// POST /api/ask.php — answers a question about an exported chat with Claude.
// Body (JSON): { lang, question, history[], them, me, gender, relation, summary, chat, excerpt }
// Returns: { answer } or { error }.

declare(strict_types=1);

use Anthropic\Client;
use Anthropic\Core\Exceptions\APIConnectionException;
use Anthropic\Core\Exceptions\APIStatusException;
use Anthropic\Core\Exceptions\AuthenticationException;
use Anthropic\Core\Exceptions\BadRequestException;
use Anthropic\Core\Exceptions\OverloadedException;
use Anthropic\Core\Exceptions\RateLimitException;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reply(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(405, ['error' => 'method_not_allowed']);
}

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$apiKey = getenv('ANTHROPIC_API_KEY') ?: ($config['anthropic_api_key'] ?? '');
$autoload = __DIR__ . '/vendor/autoload.php';
if (!$apiKey || !is_file($autoload)) {
    // The app falls back to an offline, report-based answer.
    reply(501, ['error' => 'not_configured']);
}
require $autoload;

// ---- input ------------------------------------------------------------------
$raw = file_get_contents('php://input', false, null, 0, 600_000);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) {
    reply(400, ['error' => 'bad_json']);
}
$str = static fn ($v, int $max): string => mb_substr(is_string($v) ? trim($v) : '', 0, $max);
$question = $str($in['question'] ?? '', 500);
$chat = $str($in['chat'] ?? '', 160_000);
if ($question === '' || $chat === '') {
    reply(400, ['error' => 'empty']);
}
$lang = ($in['lang'] ?? 'en') === 'ru' ? 'ru' : 'en';
$them = $str($in['them'] ?? 'Them', 80);
$me = $str($in['me'] ?? 'Me', 80);
$gender = ($in['gender'] ?? 'm') === 'f' ? 'woman' : 'man';
$relation = in_array($in['relation'] ?? '', ['partner', 'crush', 'ex', 'friend'], true) ? $in['relation'] : 'partner';
$summary = $str($in['summary'] ?? '', 4000);
$isExcerpt = !empty($in['excerpt']);

$history = [];
foreach (array_slice(is_array($in['history'] ?? null) ? $in['history'] : [], -10) as $m) {
    $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
    $content = $str($m['content'] ?? '', 4000);
    if ($content === '') {
        continue;
    }
    // keep strict user/assistant alternation
    if ($history && end($history)['role'] === $role) {
        array_pop($history);
    }
    $history[] = ['role' => $role, 'content' => $content];
}
if ($history && end($history)['role'] === 'user') {
    array_pop($history);
}
if ($history && $history[0]['role'] === 'assistant') {
    array_shift($history);
}

// ---- rate limit (per IP, per hour) -------------------------------------------
$limit = (int) ($config['rate_limit_per_hour'] ?? 40);
if ($limit > 0) {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $file = sys_get_temp_dir() . '/subtext_rl_' . hash('sha256', $ip . date('YmdH'));
    $count = (int) @file_get_contents($file);
    if ($count >= $limit) {
        reply(429, ['error' => 'rate_limited']);
    }
    @file_put_contents($file, (string) ($count + 1), LOCK_EX);
}

// ---- prompt -----------------------------------------------------------------------
$language = $lang === 'ru' ? 'Russian' : 'English';
$relationText = [
    'partner' => "their partner ({$gender})",
    'crush' => "their crush ({$gender})",
    'ex' => "their ex ({$gender})",
    'friend' => "their friend ({$gender})",
][$relation];

$system = <<<TXT
You are Subtext, a relationship-insights assistant inside a mobile app. The user ("{$me}") exported their chat with {$them}, who is {$relationText}, and asks questions about it.

How to answer:
- Base every claim on the messages below. Quote short snippets with their dates, like: 3 Oct — "just got home, was at Tom's all night".
- If the messages don't show it, say so plainly instead of guessing. Never state as fact that someone is cheating; describe what the messages show and how strong the evidence is.
- Be warm and direct, like a clear-headed friend. If the question suggests the user may be unsafe or in distress, gently mention reaching out to someone they trust or a local support line.
- Reply in {$language}. Keep it under about 150 words, plain text, no headings or tables; short bullet points are fine.
TXT;

$chatNote = $isExcerpt
    ? 'The chat is long, so this is an excerpt: messages related to the question, the most recent messages and an even sample of the rest. Gaps are marked with "…".'
    : 'This is the full chat.';

$systemBlocks = [
    ['type' => 'text', 'text' => $system],
    [
        'type' => 'text',
        'text' => "Automatic report from the app (heuristics, may be imperfect):\n{$summary}\n\n{$chatNote}\n<chat>\n{$chat}\n</chat>",
        // the chat is the same for every follow-up question, so cache it
        'cacheControl' => ['type' => 'ephemeral'],
    ],
];

$messages = [...$history, ['role' => 'user', 'content' => $question]];

// ---- call Claude ----------------------------------------------------------------------
try {
    $client = new Client(apiKey: $apiKey);
    $message = $client->beta->messages->create(
        model: 'claude-opus-5-5',
        maxTokens: 16000,
        system: $systemBlocks,
        messages: $messages,
        outputConfig: ['effort' => 'low'],
        fallbacks: 'default',
        betas: ['server-side-fallback-2026-07-01'],
    );
} catch (AuthenticationException $e) {
    error_log('subtext ask: auth ' . $e->getMessage());
    reply(501, ['error' => 'not_configured']);
} catch (RateLimitException | OverloadedException $e) {
    reply(503, ['error' => 'busy']);
} catch (BadRequestException $e) {
    error_log('subtext ask: bad request ' . $e->getMessage());
    reply(400, ['error' => 'bad_request']);
} catch (APIStatusException $e) {
    error_log('subtext ask: api ' . $e->getMessage());
    reply(502, ['error' => 'upstream']);
} catch (APIConnectionException $e) {
    reply(504, ['error' => 'unreachable']);
}

if ($message->stopReason === 'refusal') {
    reply(200, ['answer' => $lang === 'ru'
        ? 'На этот вопрос я ответить не могу. Попробуй сформулировать иначе.'
        : "I can't help with that one. Try asking it another way."]);
}

$answer = '';
foreach ($message->content as $block) {
    if ($block->type === 'text') {
        $answer .= $block->text;
    }
}
reply(200, ['answer' => trim($answer)]);
