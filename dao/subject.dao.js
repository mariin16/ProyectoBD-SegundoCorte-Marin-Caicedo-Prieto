const db = require('../services/mysql.service');

const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM subject');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM subject WHERE idsubject = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Materia no encontrada' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { name, schedule, color } = req.body;
    if (!name) return res.status(400).json({ error: 'name es requerido' });

    const [result] = await db.query(
      'INSERT INTO subject (name, schedule, color) VALUES (?, ?, ?)',
      [name, schedule, color]
    );
    res.status(201).json({ id: result.insertId, name, schedule, color });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const update = async (req, res) => {
  try {
    const { name, schedule, color } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'name es requerido' });
    }

    const [result] = await db.query(
      'UPDATE subject SET name = ?, schedule = ?, color = ? WHERE idsubject = ?',
      [name, schedule, color, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Materia no encontrada' });
    }

    res.json({
      message: 'Materia actualizada',
      id: req.params.id,
      name,
      schedule,
      color
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const remove = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM subject WHERE idsubject = ?', [req.params.id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Materia no encontrada' });
    res.json({ message: 'Materia eliminada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAll, getById, create, update, remove };