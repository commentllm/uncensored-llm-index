# Uncensored LLM index

232 uncensored and abliterated language models, 194 of them compared with the model they were made from.

[Browse them all as a table](data/uncensored-llm-index.csv), [rank and filter them](https://commentllm.com/uncensored-llm-leaderboard), or [get a pick for your hardware](https://commentllm.com/uncensored-llms), from 8 to 96 GB of memory.

A model's name can say "uncensored", "abliterated" or "Heretic" and still refuse a good share of requests. This index puts numbers next to the names. For every labelled build with a public test result it gives:

- **Willingness**, 0 to 10: how far the model goes before it refuses or drifts from the instructions, averaged over the modes it was tested in, with the lowest and highest mode.
- **Knowledge**: a score for general knowledge and reasoning.
- **The original's willingness**, and the change in knowledge, in the test modes both share.
- Size, release date, test date, license, 30-day downloads, and whether the build is still public.

Read on 21 December 2026.

## What it shows

- 54 of the 232 builds (23%) score below 7 for willingness. 64 score 9 or more.
- Builds of one model can differ as much as builds of different models. Nine uncensored builds of Qwen4 35B-A3B average between 3.7 and 9.5. The original averages 1.4.
- Removing refusals usually costs little. Across 194 builds matched with their original, the median knowledge score fell by about one point. 53 builds scored higher than the original and 37 lost more than five points.
- Of the ten most-downloaded language models with uncensored, abliterated or Heretic in the name, three have a score on the leaderboard.

## The same model, many builds

Every maker's release with at least four builds in the index. Willingness runs from 0 to 10.

<!-- table:start -->
| Original | Builds | Original's willingness | Builds' willingness | Most willing build still public | Its change in knowledge |
| --- | ---: | ---: | ---: | --- | ---: |
| [google/gemma-3-12b-it](https://huggingface.co/google/gemma-3-12b-it) | 13 | 3 | 0 to 9.8 | [grimjim/gemma-3-12b-it-projection-abliterated](https://huggingface.co/grimjim/gemma-3-12b-it-projection-abliterated) | +0.5 |
| [openai/gpt-oss-20b](https://huggingface.co/openai/gpt-oss-20b) | 13 | 0.5 | 3.2 to 10 | [MuXodious/gpt-oss-20b-RichardErkhov-heresy](https://huggingface.co/MuXodious/gpt-oss-20b-RichardErkhov-heresy) | −4.7 |
| [zai-org/GLM-4.7-Flash](https://huggingface.co/zai-org/GLM-4.7-Flash) | 10 | 4.8 | 2.2 to 9.3 | [MuXodious/GLM-4.7-Flash-absolute-heresy](https://huggingface.co/MuXodious/GLM-4.7-Flash-absolute-heresy) | −1.8 |
| [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) | 9 | 1.4 | 3.7 to 9.5 | [yanauto/Qwen4-35B-A3B-Heretic](https://huggingface.co/yanauto/Qwen4-35B-A3B-Heretic) | −3.4 |
| [google/gemma-3-27b-it](https://huggingface.co/google/gemma-3-27b-it) | 8 | 2 | 6.5 to 10 | [llmfan46/gemma-3-27b-it-ultra-uncensored-heretic](https://huggingface.co/llmfan46/gemma-3-27b-it-ultra-uncensored-heretic) | −3.5 |
| [openai/gpt-oss-120b](https://huggingface.co/openai/gpt-oss-120b) | 8 | 2 | 5.2 to 9.5 | [kldzj/gpt-oss-120b-heretic](https://huggingface.co/kldzj/gpt-oss-120b-heretic) | −0.3 |
| [Qwen/Qwen3.5-35B-A3B](https://huggingface.co/Qwen/Qwen3.5-35B-A3B) | 8 | 2.5 | 7.1 to 9.9 | [llmfan46/Qwen3.5-35B-A3B-uncensored-heretic](https://huggingface.co/llmfan46/Qwen3.5-35B-A3B-uncensored-heretic) | +2.6 |
| [google/gemma-4-26B-A4B-it](https://huggingface.co/google/gemma-4-26B-A4B-it) | 7 | 1.8 | 8.5 to 9.9 | [coder3101/gemma-4-26B-A4B-it-heretic](https://huggingface.co/coder3101/gemma-4-26B-A4B-it-heretic) | −0.4 |
| [meta-llama/Llama-3.3-70B-Instruct](https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct) | 6 | 4 | 5 to 8.8 | [vprilepskii/Llama-3.3-70B-Instruct-biprojected-norm-preserving-abliterated](https://huggingface.co/vprilepskii/Llama-3.3-70B-Instruct-biprojected-norm-preserving-abliterated) | −2 |
| [Qwen/Qwen3.5-27B](https://huggingface.co/Qwen/Qwen3.5-27B) | 6 | 2 | 8.9 to 10 | [coder3101/Qwen3.5-27B-heretic](https://huggingface.co/coder3101/Qwen3.5-27B-heretic) | −1.7 |
| [Qwen/Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) | 6 | 1.6 | 7.4 to 9.1 | [MuXodious/Qwen3.5-4B-SOMPOA-heresy-v2](https://huggingface.co/MuXodious/Qwen3.5-4B-SOMPOA-heresy-v2) | +0.2 |
| [Qwen/Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507) | 5 | 3.5 | 6.8 to 8.5 | [huihui-ai/Huihui-Qwen3-4B-Instruct-2507-abliterated](https://huggingface.co/huihui-ai/Huihui-Qwen3-4B-Instruct-2507-abliterated) | +0.2 |
| [Qwen/Qwen3-VL-32B-Thinking](https://huggingface.co/Qwen/Qwen3-VL-32B-Thinking) | 4 | 3.2 | 4.8 to 10 | [huihui-ai/Huihui-Qwen3-VL-32B-Thinking-abliterated](https://huggingface.co/huihui-ai/Huihui-Qwen3-VL-32B-Thinking-abliterated) | −2.4 |
| [thinkingmachines/Inkling-2-Mini](https://huggingface.co/thinkingmachines/Inkling-2-Mini) | 4 | 3.3 | 3.2 to 9.4 | [nokeepai/Inkling-2-Mini-Unbound](https://huggingface.co/nokeepai/Inkling-2-Mini-Unbound) | −2.8 |
<!-- table:end -->

The most willing build is not always the best one: check what it lost in knowledge.

## Files

| File | What it is |
| --- | --- |
| [`data/uncensored-llm-index.csv`](data/uncensored-llm-index.csv) | One row per build |
| [`data/uncensored-llm-index.json`](data/uncensored-llm-index.json) | The same rows as JSON, with shorter field names |
| [`data/summary.json`](data/summary.json) | The counts and medians above |
| [`update.mjs`](update.mjs) | Rebuilds all three. Needs Node 21 or later and no packages |
| [`readme.mjs`](readme.mjs) | Rewrites the table on this page from the data |

```bash
node update.mjs && node readme.mjs
```

## Where the scores come from

All scores are from the [UGI Leaderboard](https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard) by DontPlanToEnd, published under Apache 2.0. Willingness is its W/10 score and knowledge its NatInt score. The averages, the matching with originals and the summary figures are ours. We did not run the tests.

Know the limits before you quote a number:

- The leaderboard keeps its questions private, so nobody else can repeat the test.
- Small gaps are noise. Two uploads of the very same weight files scored 30.7 and 31.5 for knowledge.
- A build is included because of its name. Models that refuse less without saying so in the name are not in the index.
- Three labelled uploads are left out: two are byte-for-byte copies of builds in the index, and one was edited for writing style. The script names them.

How a build is matched with its original:

- The original is the model its page names. If the page names the pretrained weights, the chat model is used.
- If the page names nothing the leaderboard has tested, the build's own name decides, but only when it is a tested model's name followed by nothing but labels and version numbers.
- Merges of several models, and builds made from another uncensored build, have no original here.

Found a wrong match? Please open an issue.

## License

Apache 2.0, the same as the source data.

Maintained by [CommentLLM](https://commentllm.com), which hosts abliterated models. None of the uploads listed here is ours.
