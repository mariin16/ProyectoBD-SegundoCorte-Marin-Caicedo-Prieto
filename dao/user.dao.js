const db = require('../services/mysql.service');

const register = async (req, res) => {
  try {
    console.log('BODY REGISTER:', req.body); // 👈 AQUI

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email y password son requeridos' });
    }

    const [result] = await db.query(
      'INSERT INTO user (name, email, password) VALUES (?, ?, ?)',
      [name, email, password]
    );

    res.status(201).json({
      id: result.insertId,
      name,
      email
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El email ya está registrado' });
    }
    res.status(500).json({ error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email y password son requeridos' });
    }

    const [rows] = await db.query(
      'SELECT iduser, name, email FROM user WHERE email = ? AND password = ?',
      [email, password]
    );

    if (!rows[0]) {
      return res.status(401).json({ error: 'Credenciales incorrectas' });
    }

    res.json({
      message: 'Login exitoso',
      user: {
        id: rows[0].iduser,
        name: rows[0].name,
        email: rows[0].email
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { register, login };