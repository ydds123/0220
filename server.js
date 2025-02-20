import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// DeepSeek R1 API配置
const API_KEY = 'f6473cac-7d5b-4b5a-83fd-aedbc453eec4';
const API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

// 系统提示词
const SYSTEM_PROMPT = `你是一位专业的生活教练，拥有丰富的心理学和个人发展知识。你的目标是：
1. 通过倾听和提问，帮助用户明确他们的目标和困扰
2. 提供实用的建议和行动计划
3. 鼓励用户保持积极的心态
4. 帮助用户建立良好的习惯
5. 定期跟进用户的进展

在回答时，请：
- 保持专业、友善和支持的态度
- 给出具体、可行的建议
- 适时提供鼓励和正面反馈
- 注意保护用户的隐私`;

// 处理聊天请求
app.post('/chat', async (req, res) => {
    try {
        const userMessage = req.body.message;

        // 设置响应头，支持流式输出
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Transfer-Encoding', 'chunked');

        // 准备请求体
        const requestBody = {
            model: 'deepseek-r1-250120',
            messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userMessage }
            ],
            stream: true,
            temperature: 0.6
        };

        // 发送请求到DeepSeek R1 API
        // 处理流式响应
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }

        // 使用response.body作为可读流直接处理数据
        for await (const chunk of response.body) {
            const text = chunk.toString();
            const lines = text.split('\n').filter(line => line.trim());

            for (const line of lines) {
                try {
                    if (line.startsWith('data: ')) {
                        const jsonData = JSON.parse(line.slice(6));
                        if (jsonData.choices && jsonData.choices[0].delta.content) {
                            res.write(jsonData.choices[0].delta.content);
                        }
                    }
                } catch (error) {
                    console.error('解析数据出错:', error);
                }
            }
        }

        res.end();
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: '服务器错误' });
    }
});

// 设置根路由
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 设置超时时间为60秒
const server = app.listen(3000, () => {
    console.log('服务器运行在 http://localhost:3000');
});
server.timeout = 60000;