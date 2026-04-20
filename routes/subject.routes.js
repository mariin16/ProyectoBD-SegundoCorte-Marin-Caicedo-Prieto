const express = require('express');
const router = express.Router();
const subjectDao = require('../dao/subject.dao');

router.get('/', subjectDao.getAll);
router.get('/:id', subjectDao.getById);
router.post('/', subjectDao.create);
router.put('/:id', subjectDao.update);
router.delete('/:id', subjectDao.remove);

module.exports = router;