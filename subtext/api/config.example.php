<?php
// Copy to config.php (or set the ANTHROPIC_API_KEY environment variable instead).
return [
    'anthropic_api_key' => 'sk-ant-...',
    // Requests per IP per hour (simple file-based limiter). 0 disables it.
    'rate_limit_per_hour' => 40,
];
