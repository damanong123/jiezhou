const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

const users = {};

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }

  if (users[username]) {
    return res.status(400).json({ success: false, message: '用户名已存在' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  users[username] = {
    username,
    password: hashedPassword,
    highScore: 0,
    bestRating: null
  };

  res.json({ success: true, message: '注册成功' });
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: '用户名和密码不能为空' });
  }

  const user = users[username];
  if (!user) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    return res.status(401).json({ success: false, message: '用户名或密码错误' });
  }

  res.json({
    success: true,
    message: '登录成功',
    user: {
      username: user.username,
      highScore: user.highScore,
      bestRating: user.bestRating
    }
  });
});

app.post('/api/save-score', (req, res) => {
  const { username, score, rating } = req.body;

  if (!users[username]) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  const user = users[username];
  if (score > user.highScore) {
    user.highScore = score;
    user.bestRating = rating;
  }

  res.json({ success: true, message: '分数保存成功' });
});

app.get('/api/user/:username', (req, res) => {
  const { username } = req.params;
  const user = users[username];

  if (!user) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  res.json({
    success: true,
    user: {
      username: user.username,
      highScore: user.highScore,
      bestRating: user.bestRating
    }
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.listen(PORT, () => {
  console.log(`节奏游戏服务器运行在 http://localhost:${PORT}`);
});
