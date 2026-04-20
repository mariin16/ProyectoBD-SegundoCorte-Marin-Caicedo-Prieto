const db = require('../services/mysql.service');

const getBySubject = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, t.name as type_name 
       FROM activity a
       JOIN type_activity ta ON a.idactivity = ta.activity_idactivity
       JOIN type t ON ta.type_idtype = t.idtype
       WHERE a.subject_idsubject = ?`,
      [req.params.subject_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const create = async (req, res) => {
  try {
    const { date, activitycol, percent, subject_idsubject, type_idtype } = req.body;
    if (!subject_idsubject || !type_idtype)
      return res.status(400).json({ error: 'subject_idsubject y type_idtype son requeridos' });

    const [result] = await db.query(
      'INSERT INTO activity (date, activitycol, percent, subject_idsubject) VALUES (?, ?, ?, ?)',
      [date, activitycol, percent, subject_idsubject]
    );
    const idactivity = result.insertId;

    await db.query(
      'INSERT INTO type_activity (type_idtype, activity_idactivity) VALUES (?, ?)',
      [type_idtype, idactivity]
    );

    res.status(201).json({ id: idactivity, date, activitycol, percent, subject_idsubject, type_idtype });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getTypes = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM type');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const update = async (req, res) => {
  try {
    const { activitycol, date, percent, subject_idsubject, type_idtype } = req.body;

    // 1. actualizar actividad
    const [result] = await db.query(
      `UPDATE activity 
       SET activitycol = ?, date = ?, percent = ?, subject_idsubject = ?
       WHERE idactivity = ?`,
      [activitycol, date, percent, subject_idsubject, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Actividad no encontrada' });
    }

    // 2. actualizar tipo (tabla intermedia)
    await db.query(
      `UPDATE type_activity 
       SET type_idtype = ? 
       WHERE activity_idactivity = ?`,
      [type_idtype, req.params.id]
    );

    res.json({
      message: 'Actividad actualizada',
      id: req.params.id
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
const remove = async (req, res) => {
  try {
    await db.query('DELETE FROM type_activity WHERE activity_idactivity = ?', [req.params.id]);
    const [result] = await db.query('DELETE FROM activity WHERE idactivity = ?', [req.params.id]);
    if (result.affectedRows === 0)
      return res.status(404).json({ error: 'Actividad no encontrada' });
    res.json({ message: 'Actividad eliminada' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getBySubject, create, getTypes,update, remove };