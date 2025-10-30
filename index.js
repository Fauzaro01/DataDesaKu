require('dotenv').config({quiet: true});
const express = require('express');
const logger = require('morgan');
const path = require('path');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger('dev'));
app.set('view engine', 'ejs');

app.get('/', (req, res) => {
    res.render('index', { title: 'Home' });
});

app.listen(process.env.PORT, () => {
    console.log(`[🚀] DataDesaKu listening at http://localhost:${process.env.PORT}`);
});
