const express = require('express');
const router = express.Router();
const activityDao = require('../dao/activity.dao');

router.get('/types', activityDao.getTypes);
router.get('/subject/:subject_id', activityDao.getBySubject);
router.post('/', activityDao.create);
router.put('/:id', activityDao.update);
router.delete('/:id', activityDao.remove);

module.exports = router;