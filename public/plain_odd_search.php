<?php
   include('session.php');
   date_default_timezone_set('Asia/Yangon');
   echo "<table><tr><td>";
   echo '<a href = "index.php" class="button-one">Main</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b22" class="button-one">Plain main</a>';
   echo '</td></tr>';
   echo'</table>'
        ?>
<html lang="en">
    <head>
        <link rel="stylesheet" href="css/styles.css">
        <title>product entry</title>
        <style>
            li{
                font-size: 20px;
                display: inline;
            }
            tr td{
                font-size: 20px;
                padding: 5px 10px;
            }
            .my-form{
                display:flex;
                flex-direction:row;
                align-items:stretch;
            }
            .my-form input[type="text"],
            .my-form input[type="submit"]{
                flex:1;
                padding:5px;
                font-size:25px;
                
            }
            .my-form label{
                font-size:25px
            }
        </style>
    </head>
    <body>
        <h1>product name entry</h1><!-- s10 header -->
        <form action="plain_odd_detail.php" method ="post" class="my-form"><!-- style define should be same as class name-->
            <label for="product_id">product_id:</label>
            <input type ="text" id="product_id" name="product_id">
            <input type="submit" value="submit">
    </body>       
