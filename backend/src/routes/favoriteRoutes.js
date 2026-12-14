const express = require('express')
const { list, add, remove } = require('../controllers/favoriteController')
const userAuthMiddleware = require('../middlewares/userAuthMiddleware')
const router = express.Router()

// Todas as rotas são do cliente logado
router.use(userAuthMiddleware)
router.get('/', list)
router.post('/:productId', add)
router.delete('/:productId', remove)

module.exports = router