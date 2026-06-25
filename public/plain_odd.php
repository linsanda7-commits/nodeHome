<?php
   include 'session.php';
   date_default_timezone_set('Asia/Yangon');
   if (isset($_GET['plain_type'])){
    $myLike = $_GET['plain_type'];
   }
   echo $myLike;

   //home button
   echo "<table><tr><td>";
   echo '<a href = "index.php" class="button-one">Main</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b35" class="button-one">b35</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b27" class="button-one">b27</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b22" class="button-one">b22</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b18" class="button-one">b18</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b16" class="button-one">b16</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=b12" class="button-one">b12</a>';
   echo "</td></tr>";
   echo "<tr><td>";
   echo '<a href ="plain_odd_search.php">search</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g35" class="button-one">g35</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g27" class="button-one">g27</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g22" class="button-one">g22</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g18" class="button-one">g18</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g16" class="button-one">g16</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=g12" class="button-one">g12</a>';
   echo "</td></tr>";
   echo "<tr><td>";
   echo '<a href = "plain_odd2.php?plain_type=4b4&plain_type2=4bb4" class="button-one">other</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r35" class="button-one">r35</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r27" class="button-one">r27</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r22" class="button-one">r22</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r18" class="button-one">r18</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r16" class="button-one">r16</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=r12" class="button-one">r12</a>';
   echo "</td></tr>";
   echo "<tr><td>";
   echo '<a href = "plain_odd.php?plain_type=gi" class="button-one">gi</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a28" class="button-one">a28</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a22" class="button-one">a22</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a18" class="button-one">a18</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a16" class="button-one">a16</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a14" class="button-one">a14</a>';
   echo '</td><td>';
   echo '<a href = "plain_odd.php?plain_type=a12" class="button-one">a12</a>';
   echo "</td></tr>";
   echo "</table>";


       //create a new mysqli object
    $mysqli= new mysqli($servername, $username, $password, $dbname);
       //check connection
    if ($mysqli->connect_errno){
           echo "Failed to connect to data:".$mysqli->connect_error;
       }
   
    $sql="SELECT `i`.`product_id`,`i`.`qty`, `p`.`update`,`p`.`remark`,`p`.`run_serial`
    FROM `product_follow2_f` as `p` LEFT JOIN `inventory_detail_f` as `i` ON `p`.`run_serial` = `i`.`run_serial` 
    WHERE `p`.`valid`=0 AND `i`.`product_id` like ? AND `i`.`product_id` like ? ORDER BY `i`.`product_id`";
    $stmt=$mysqli->prepare($sql);
    $myLike="%".$myLike;
    $myPlain='cpl%';
    $stmt->bind_param("ss", $myLike, $myPlain);
    //$stmt->bind_param("s", $factory_name);
    
    $stmt->execute();
    $result=$stmt->get_result();
    if ($result->num_rows > 0) {
        echo "<table><tr><th>id</th>";
        echo "<th>order_date</th>";
        echo "<th>qty</th>";
        echo "<th>remark</th>";
        echo "<th>run_serial</th>";
        echo "</tr>";
        $count = 1;
        while($row=$result->fetch_assoc()){
            // change to lower case lowercase
            $lower_string=strtolower($row['product_id']);
            if ($count > 100){
                break;
            }//end if-2
            //if-3
                $count++;
                $date_input=strtotime($row['update']);
                $run_serial=$row['run_serial'];
                echo "<tr><td>";
                echo $row['product_id'];
                echo "</td>";
                echo "<td>".date('Y/m/d',$date_input);
                echo "</td><td>";
                echo $row['qty'];
                echo "</td><td>";
                echo $row['remark'];
                echo "</td><td>";
                echo '<a href = "plain_odd_remark.php?id='.$run_serial.'" class="button">';
                echo $row['run_serial'];                
                echo '</a></td>';
                #echo $row['run_serial'];
                echo "</td></tr>";
        }
    }
    $stmt->close();
    $mysqli->close();

?>
<!DOCTYPE html>
<html lang="en">
    <head>
        <link rel="stylesheet" href="css/styles.css">
        <title>invoce</title>
        <style>
            a{
                font-size: 20px;
            }

            li{
                font-size: 20px;
                display: inline;
            }
            tr td{
                font-size: 30px;
                padding: 5px 10px;
            }
            .container{
            font-size: 12px;
            }
            input[type=text] {
            font-size: 25px;
            padding: 4px 4px;
            margin: 8px 0;
            display: inline-block;
            border: 1px solid black;
            box-sizing: border-box;
            }
            .button-one{
            display: inline-block;
            border-radius: 4px;   
            border: none;
            color: #OOFFOO;
            text-align: center;
            font-size: 16px;
            padding: 10px;
            width: 70px;
            cursor: pointer;
            margin: 5px;
            }
            .button-one:hover{
            background-color: #3c8dbc;    
            }
            .button-two {
            background-color: #4CAF50;
            font-size: 23px;
            color: white;
            padding: 20px 20px;
            margin: 8px 0;
            border: none;
            cursor: pointer;
            width: 100%;
            }

        </style>
    </head>
    <body>

    </body>       

</html>